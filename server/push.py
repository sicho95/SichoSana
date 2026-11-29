"""Web Push opt-in : clés locales, abonnements authentifiés et rappels conditionnels."""
import base64
import hashlib
import json
import logging
import re
import time
from datetime import datetime, date
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo
from server import accounts, astrology

LOG = logging.getLogger("sichosana.push")
DEFAULTS = {"horoscope":{"enabled":True,"time":"07:30"},
            "reflection":{"enabled":True,"time":"08:30"},
            "learning":{"enabled":True,"time":"18:30"},
            "sequence":{"enabled":True,"time":"10:00","weekday":6}}
DAY = 86400
PREFIX = "/api/v1/push/"
HOSTS = {"fcm.googleapis.com", "android.googleapis.com", "updates.push.services.mozilla.com",
         "web.push.apple.com", "push.services.mozilla.com", "notify.windows.com"}

def init_schema(c):
    c.executescript("""
    CREATE TABLE IF NOT EXISTS push_vapid (
        id INTEGER PRIMARY KEY CHECK(id=1), private_key TEXT NOT NULL, public_key TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS push_devices (
        user_id TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
        device_id TEXT NOT NULL, endpoint TEXT NOT NULL UNIQUE,
        subscription TEXT NOT NULL, profile_id TEXT NOT NULL,
        timezone TEXT NOT NULL, prefs TEXT NOT NULL, token_hash TEXT NOT NULL,
        PRIMARY KEY(user_id,device_id)
    );
    CREATE TABLE IF NOT EXISTS push_deliveries (
        user_id TEXT NOT NULL, device_id TEXT NOT NULL, kind TEXT NOT NULL,
        last_sent INTEGER NOT NULL DEFAULT 0, last_slot TEXT NOT NULL DEFAULT '',
        last_attempt INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY(user_id,device_id,kind),
        FOREIGN KEY(user_id,device_id) REFERENCES push_devices(user_id,device_id) ON DELETE CASCADE
    );
    """)

def encode(b):
    return base64.urlsafe_b64encode(b).decode("ascii").rstrip("=")

def decode(value, length):
    if not isinstance(value,str) or not re.fullmatch(r"[A-Za-z0-9_-]+={0,2}",value) or len(value)>150:
        raise ValueError("Clé push invalide.")
    b=base64.b64decode(value+"="*((-len(value))%4),altchars=b"-_",validate=True)
    if len(b)!=length: raise ValueError("Clé push invalide.")
    return b

def keys(c):
    row=c.execute("SELECT private_key,public_key FROM push_vapid WHERE id=1").fetchone()
    if row: return tuple(row)
    from cryptography.hazmat.primitives.asymmetric import ec
    from cryptography.hazmat.primitives import serialization
    key=ec.generate_private_key(ec.SECP256R1())
    private=encode(key.private_bytes(serialization.Encoding.DER,serialization.PrivateFormat.PKCS8,serialization.NoEncryption()))
    public=encode(key.public_key().public_bytes(serialization.Encoding.X962,serialization.PublicFormat.UncompressedPoint))
    c.execute("INSERT OR IGNORE INTO push_vapid VALUES(1,?,?)",(private,public))
    return tuple(c.execute("SELECT private_key,public_key FROM push_vapid WHERE id=1").fetchone())

def valid_device(value):
    if not isinstance(value,str) or not re.fullmatch(r"[a-zA-Z0-9_-]{16,80}",value):
        raise ValueError("Appareil invalide.")
    return value

def clean_subscription(sub):
    if not isinstance(sub,dict): raise ValueError("Abonnement invalide.")
    ep=sub.get("endpoint","")
    if not isinstance(ep,str) or len(ep)>2000: raise ValueError("Endpoint invalide.")
    u=urlsplit(ep); host=u.hostname or ""
    if (u.scheme!="https" or u.username or u.password or u.port not in (None,443)
        or u.fragment or not u.path.startswith("/") or not (
            host in HOSTS or host.endswith(".web.push.apple.com") or host.endswith(".notify.windows.com"))):
        raise ValueError("Service Web Push non pris en charge.")
    values=sub.get("keys",{})
    if not isinstance(values,dict): raise ValueError("Clés manquantes.")
    if decode(values.get("p256dh"),65)[0]!=4: raise ValueError("Clé publique invalide.")
    decode(values.get("auth"),16)
    return {"endpoint":ep,"keys":{"p256dh":values["p256dh"],"auth":values["auth"]}}

def preferences(raw):
    if not isinstance(raw,dict): raise ValueError("Préférences invalides.")
    result={}
    for kind in DEFAULTS:
        item=raw.get(kind,{})
        if not isinstance(item,dict) or not isinstance(item.get("enabled"),bool) or not re.fullmatch(r"(?:[01]\d|2[0-3]):[0-5]\d",str(item.get("time",""))):
            raise ValueError("Horaires invalides.")
        result[kind]={"enabled":item["enabled"],"time":item["time"]}
        if kind=="sequence":
            day=item.get("weekday",6)
            if type(day) is not int or not 0<=day<=6: raise ValueError("Jour invalide.")
            result[kind]["weekday"]=day
    return result

def profile_for(c,user,profile):
    row=c.execute("SELECT payload FROM account_snapshots WHERE user_id=?",(user,)).fetchone()
    if not row:return None
    return next((p for p in json.loads(row[0]).get("profiles",[]) if p.get("id")==profile),None)

def register(c,user,token,payload):
    device=valid_device(payload.get("deviceId"))
    profile=payload.get("profileId")
    if not isinstance(profile,str) or not profile_for(c,user,profile):
        raise ValueError("Synchronise le profil avant d’activer les rappels.")
    sub=clean_subscription(payload.get("subscription"))
    prefs=preferences(payload.get("preferences"))
    zone=payload.get("timezone","Europe/Paris")
    if not isinstance(zone,str) or len(zone)>100: raise ValueError("Fuseau invalide.")
    try:ZoneInfo(zone)
    except Exception:raise ValueError("Fuseau horaire invalide.")
    old=c.execute("SELECT user_id,device_id,subscription FROM push_devices WHERE endpoint=?",(sub["endpoint"],)).fetchone()
    if old and (old["user_id"],old["device_id"])!=(user,device):
        if json.loads(old["subscription"])["keys"]!=sub["keys"]:raise ValueError("Abonnement déjà utilisé.")
        c.execute("DELETE FROM push_devices WHERE user_id=? AND device_id=?",(old["user_id"],old["device_id"]))
    count=c.execute("SELECT COUNT(*) FROM push_devices WHERE user_id=? AND device_id!=?",(user,device)).fetchone()[0]
    if count>=10:raise ValueError("Dix appareils maximum par compte.")
    c.execute("""INSERT INTO push_devices VALUES(?,?,?,?,?,?,?,?)
        ON CONFLICT(user_id,device_id) DO UPDATE SET endpoint=excluded.endpoint,
        subscription=excluded.subscription,profile_id=excluded.profile_id,timezone=excluded.timezone,
        prefs=excluded.prefs,token_hash=excluded.token_hash""",
        (user,device,sub["endpoint"],json.dumps(sub),profile,zone,json.dumps(prefs),accounts.tokhash(token)))
    return {"enabled":True}

def reflection(profile_id,user_id,day,phrases):
    seed=5381
    for char in profile_id+":"+user_id+":reflection-v3":
        # Même calcul que Array.from(...).charCodeAt(0) côté navigateur.
        n=ord(char)
        if n>0xffff:n=0xd800+((n-0x10000)>>10)
        seed=(seed*33+n)&0xffffffff
    order=list(range(len(phrases)))
    for i in range(len(order)-1,0,-1):
        seed=(seed*1664525+1013904223)&0xffffffff
        j=seed%(i+1)
        order[i],order[j]=order[j],order[i]
    return phrases[order[(day-date(1970,1,1)).days%len(order)]]

def load_catalog(root):
    def read(name):return json.loads((root/"data"/name).read_text(encoding="utf-8"))
    return {"phrases":read("reflections.json")["reflections"],
            "routines":read("salutations.json")["routines"]+read("yoga.json").get("sequences",[]),
            "poses":{p["id"]:p["nom"] for p in read("yoga.json")["poses"]+read("salutations.json")["extraPoses"]},
            "learnable":set(read("pose-guidance.json")["poses"])}

def due_payload(kind,p,user,local,stamp,last,catalog):
    mastered=p.get("masteredPoseStatus") or {}
    def is_mastered(i):return isinstance(mastered.get(i),dict) and mastered[i].get("mastered") is True
    if kind=="horoscope":
        sign=p.get("zodiac")
        if sign not in astrology.SIGNS:return None
        # Ne pas annoncer une lecture indisponible ou non actualisée.
        reading=astrology.daily(sign,"daily")
        if not reading.get("available") or reading.get("periodKey")!=local.date().isoformat():return None
        return {"title":"Ton horoscope du jour · "+sign,"body":"Ta lecture du jour est disponible. Un instant pour réfléchir.","route":"astro"}
    if kind=="reflection":
        if not catalog["phrases"]:return None
        return {"title":"La phrase du jour","body":reflection(p["id"],user,local.date(),catalog["phrases"]),"route":"reflection"}
    if kind=="learning":
        if stamp-last<2*DAY:return None
        learning=p.get("learningPoseStatus") or {}
        candidates=[]
        for i in catalog["learnable"]:
            v=learning.get(i)
            old=mastered.get(i)
            at=v.get("at",0) if isinstance(v,dict) else 0
            if isinstance(old,dict) and old.get("mastered") is False:
                at=max(at,old.get("at",0)) if isinstance(old.get("at",0),(int,float)) and isinstance(at,(int,float)) else at
            if isinstance(at,(int,float)) and at>0 and stamp-at/1000>=2*DAY and not is_mastered(i):
                candidates.append((at,i))
        if not candidates:return None
        _,i=min(candidates)
        return {"title":"On reprend doucement ?","body":"Continue l’apprentissage : "+catalog["poses"].get(i,i)+".","route":"pose:"+i}
    if kind=="sequence":
        choices=[]
        for r in catalog["routines"]:
            required=r.get("fullPrerequisites" if p.get("practiceMode")=="complete" else "easyPrerequisites",[])
            if required and all(is_mastered(i) for i in required):choices.append(r)
        if not choices:return None
        # Alterner les propositions lorsque plusieurs enchaînements sont accessibles.
        r=choices[(local.date().toordinal()//7)%len(choices)]
        return {"title":"Un enchaînement à pratiquer","body":r["name"]+" est accessible. À ton rythme !","route":"sequence:"+r["id"]}
    return None

def slot_for(kind,settings,local):
    if not settings.get("enabled"):return None
    h,m=map(int,settings["time"].split(":"))
    elapsed=local.hour*60+local.minute-(60*h+m)
    if not 0<=elapsed<120:return None # pas de rattrapage tardif après une panne
    if kind=="sequence" and local.weekday()!=settings["weekday"]:return None
    if kind=="sequence":
        y,w,_=local.isocalendar()
        return f"{y}-W{w:02}"
    return local.date().isoformat()

def send(private,sub,payload):
    from pywebpush import webpush,WebPushException
    import requests
    class NoRedirect(requests.Session):
        def request(self,*args,**kwargs):
            kwargs["allow_redirects"]=False
            return super().request(*args,**kwargs)
    # L'endpoint est à nouveau validé juste avant l'appel réseau.
    sub=clean_subscription(sub)
    with NoRedirect() as session:
        try:
            webpush(subscription_info=sub,data=json.dumps(payload,ensure_ascii=False),
                    vapid_private_key=private,vapid_claims={"sub":"https://yoga.sicho.cc.cd"},
                    ttl=7200,timeout=10,requests_session=session)
            return "sent"
        except WebPushException as ex:
            if ex.response is not None and ex.response.status_code in (404,410):return "expired"
            return "failed"
        except (requests.RequestException,ValueError):
            return "failed"

def deliver(cfactory,root,stamp=None,sender=send):
    stamp=int(time.time() if stamp is None else stamp)
    with cfactory() as c:
        rows=c.execute("""SELECT d.* FROM push_devices d JOIN accounts a ON a.id=d.user_id
            WHERE a.status='active' AND a.must_change=0""").fetchall()
        if not rows:return
        private=keys(c)[0]
    catalog=load_catalog(root)
    for row in rows:
        try:
            user,device=row["user_id"],row["device_id"]
            local=datetime.fromtimestamp(stamp,ZoneInfo(row["timezone"]))
            prefs=json.loads(row["prefs"])
            with cfactory() as c:
                p=profile_for(c,user,row["profile_id"])
            if not p:continue
            for kind,setting in prefs.items():
                slot=slot_for(kind,setting,local)
                if slot is None:continue
                with cfactory() as c:
                    current=c.execute("SELECT endpoint,prefs,profile_id FROM push_devices WHERE user_id=? AND device_id=?",(user,device)).fetchone()
                    if not current or current["endpoint"]!=row["endpoint"] or current["prefs"]!=row["prefs"] or current["profile_id"]!=row["profile_id"]:break
                    delivery=c.execute("SELECT * FROM push_deliveries WHERE user_id=? AND device_id=? AND kind=?",(user,device,kind)).fetchone()
                    if delivery and (delivery["last_slot"]==slot or stamp-delivery["last_attempt"]<600):continue
                    last=delivery["last_sent"] if delivery else 0
                payload=due_payload(kind,p,user,local,stamp,last,catalog)
                if not payload:continue
                payload.update({"tag":"sichosana-"+kind,"profileId":row["profile_id"]})
                with cfactory() as c:
                    c.execute("""INSERT INTO push_deliveries(user_id,device_id,kind,last_attempt) VALUES(?,?,?,?)
                    ON CONFLICT(user_id,device_id,kind) DO UPDATE SET last_attempt=excluded.last_attempt""",(user,device,kind,stamp))
                outcome=sender(private,json.loads(row["subscription"]),payload)
                with cfactory() as c:
                    if outcome=="sent":
                        c.execute("UPDATE push_deliveries SET last_sent=?,last_slot=? WHERE user_id=? AND device_id=? AND kind=?",(stamp,slot,user,device,kind))
                    elif outcome=="expired":
                        c.execute("DELETE FROM push_devices WHERE user_id=? AND device_id=? AND endpoint=?",(user,device,row["endpoint"]))
                        break
        except Exception as exc:
            # Ne jamais journaliser les endpoints ni les clés.
            LOG.warning("Rappel non envoyé (%s)",type(exc).__name__)

def api(handler,method,path,cfactory):
    if not path.startswith(PREFIX):return False
    from urllib.parse import parse_qs
    action=path[len(PREFIX):]
    try:
        if (method,action) not in {("GET","config"),("POST","subscribe"),("POST","unsubscribe"),("POST","test")}:
            handler.json_response(404,{"error":"Route inexistante."});return True
        with cfactory() as c:
            user=accounts.bearer_user(c,handler.headers)["id"]
            if action=="config":
                params=parse_qs(urlsplit(handler.path).query)
                device=valid_device(params.get("device",[""])[0])
                row=c.execute("SELECT profile_id,timezone,prefs FROM push_devices WHERE user_id=? AND device_id=?",(user,device)).fetchone()
                try:import pywebpush
                except ImportError:
                    handler.json_response(503,{"error":"Service Web Push non installé."});return True
                result={"publicKey":keys(c)[1],"enabled":bool(row),"preferences":json.loads(row["prefs"]) if row else DEFAULTS,"profileId":row["profile_id"] if row else None}
            else:
                payload=handler.body_json()
                device=valid_device(payload.get("deviceId"))
                if action=="subscribe":
                    result=register(c,user,handler.headers["Authorization"][7:],payload)
                elif action=="unsubscribe":
                    c.execute("DELETE FROM push_devices WHERE user_id=? AND device_id=?",(user,device))
                    result={"enabled":False}
                else:
                    row=c.execute("SELECT * FROM push_devices WHERE user_id=? AND device_id=?",(user,device)).fetchone()
                    if not row:raise ValueError("Active d’abord les notifications.")
                    now=int(time.time())
                    prior=c.execute("SELECT last_attempt FROM push_deliveries WHERE user_id=? AND device_id=? AND kind='test'",(user,device)).fetchone()
                    if prior and now-prior[0]<60:raise ValueError("Attends une minute entre deux tests.")
                    c.execute("""INSERT INTO push_deliveries(user_id,device_id,kind,last_attempt) VALUES(?,?,'test',?)
                    ON CONFLICT(user_id,device_id,kind) DO UPDATE SET last_attempt=excluded.last_attempt""",(user,device,now))
                    private=keys(c)[0]
                    c.commit()
                    outcome=send(private,json.loads(row["subscription"]),{"title":"SichoSana","body":"Tes notifications fonctionnent !","route":"home","tag":"sichosana-test","profileId":row["profile_id"]})
                    if outcome=="expired":c.execute("DELETE FROM push_devices WHERE user_id=? AND device_id=?",(user,device))
                    result={"sent":outcome=="sent"}
        handler.json_response(200,result)
    except accounts.AccountError as exc:handler.json_response(exc.status,{"error":str(exc)})
    except (ValueError,TypeError,KeyError):handler.json_response(400,{"error":"Paramètres Web Push invalides. Vérifie le profil, les horaires et le navigateur."})
    except Exception as exc:
        LOG.warning("API push : %s",type(exc).__name__)
        handler.json_response(503,{"error":"Notifications momentanément indisponibles."})
    return True
