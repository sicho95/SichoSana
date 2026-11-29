import json,sqlite3,unittest
from datetime import datetime,timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
from unittest.mock import patch
from server import push,accounts

ROOT=Path(__file__).resolve().parents[1]/"static"
class PushTests(unittest.TestCase):
    def setUp(self):
        self.catalog=push.load_catalog(ROOT)
        self.local=datetime(2026,11,29,18,30,tzinfo=ZoneInfo("Europe/Paris"))
        self.stamp=int(self.local.timestamp())
        self.p={"id":"p","masteredPoseStatus":{},"learningPoseStatus":{}}
    def test_schedule(self):
        self.assertEqual(push.slot_for("learning",push.DEFAULTS["learning"],self.local),"2026-11-29")
        self.assertIsNone(push.slot_for("learning",push.DEFAULTS["learning"],self.local-timedelta(minutes=1)))
        self.assertIsNone(push.slot_for("learning",push.DEFAULTS["learning"],self.local+timedelta(hours=2)))
        self.assertIsNone(push.slot_for("sequence",push.DEFAULTS["sequence"],self.local))
        self.assertEqual(push.slot_for("sequence",push.DEFAULTS["sequence"],self.local.replace(hour=10,minute=0)),"2026-W48")
    def test_learning_condition(self):
        def due(last=0):return push.due_payload("learning",self.p,"u",self.local,self.stamp,last,self.catalog)
        self.assertIsNone(due())
        self.p["learningPoseStatus"]["tadasana"]={"at":(self.stamp-86400)*1000}
        self.assertIsNone(due())
        self.p["learningPoseStatus"]["tadasana"]["at"]=(self.stamp-172800)*1000
        self.assertEqual(due()["route"],"pose:tadasana")
        self.assertIsNone(due(self.stamp-86400))
        self.p["masteredPoseStatus"]["tadasana"]={"mastered":True}
        self.assertIsNone(due())
    def test_sequence_and_horoscope(self):
        def due(k):return push.due_payload(k,self.p,"u",self.local,self.stamp,0,self.catalog)
        self.assertIsNone(due("sequence"))
        self.assertIsNone(due("horoscope"))
        r=self.catalog["routines"][0]
        self.p["masteredPoseStatus"]={i:{"mastered":True} for i in r["easyPrerequisites"]}
        self.assertEqual(due("sequence")["route"],"sequence:"+r["id"])
        self.p["zodiac"]="Verseau"
        with patch("server.push.astrology.daily",return_value={"available":False}):self.assertIsNone(due("horoscope"))
        with patch("server.push.astrology.daily",return_value={"available":True,"periodKey":"2026-11-29"}):self.assertEqual(due("horoscope")["route"],"astro")
    def test_reflection_stable(self):
        phrases=self.catalog["phrases"]
        day=self.local.date()
        self.assertEqual(push.reflection("p","u",day,phrases),push.reflection("p","u",day,phrases))
        self.assertEqual(len({push.reflection("p","u",day+timedelta(days=i),phrases) for i in range(400)}),400)
    def test_subscription_validation(self):
        k={"p256dh":push.encode(b"\x04"+b"x"*64),"auth":push.encode(b"a"*16)}
        for ep in ("http://fcm.googleapis.com/x","https://127.0.0.1/x","https://web.push.apple.com.evil.example/x","https://a@fcm.googleapis.com/x","https://fcm.googleapis.com:444/x"):
            with self.assertRaises(ValueError):push.clean_subscription({"endpoint":ep,"keys":k})
        self.assertEqual(push.clean_subscription({"endpoint":"https://web.push.apple.com/Qabc","keys":k})["keys"],k)
    def test_vapid_persistent(self):
        try:import cryptography
        except ImportError:self.skipTest("cryptography absent du précontrôle sans dépendances")
        c=sqlite3.connect(":memory:")
        accounts.init_schema(c);push.init_schema(c)
        a=push.keys(c);b=push.keys(c)
        self.assertEqual(a,b);self.assertEqual(len(push.decode(a[1],65)),65)
        self.assertNotEqual(a[0],a[1])
