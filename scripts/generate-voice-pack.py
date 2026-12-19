#!/usr/bin/env python3
"""Pré-génère les voix SichoSana avec l'identité Vivienne de ResurGo Running."""
import argparse
import asyncio
import hashlib
import json
import re
import unicodedata
import subprocess
from pathlib import Path

VOICE = "fr-FR-VivienneMultilingualNeural"
RATE_YOGA, RATE_MEDITATION, PITCH, VOLUME = "-22%", "-32%", "-1Hz", "+0%"

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def spoken_title(pose, variant=None):
    # Translittération sans diacritiques pour le synthétiseur, graphie savante conservée à l'écran.
    name = pose.get("nom", "").lower()
    name = {"tadasana":"la ","balasana":"la ","marjaryasana":"le ","adho-mukha":"le ","virabhadrasana2":"le ","bhujangasana":"le ","baddha-konasana":"le ","vrksasana":"l’","anjaneyasana":"la ","paschimottanasana":"la ","supta-matsyendrasana":"la ","setu-bandha":"le ","savasana":"la ","urdhva-hastasana":"les ","uttanasana":"la ","ardha-uttanasana":"la ","phalakasana":"la ","chaturanga":"la ","urdhva-mukha":"le ","ardha-chandra-lateral":"l’","utthita-tadasana":"l’","utkata-konasana":"la ","trikonasana":"le ","parsvottanasana":"la ","skandasana":"la ","utthita-parsvakonasana":"l’","baddha-parsvakonasana":"l’","svarga-dvijasana":"l’"}.get(pose["id"], "") + name.replace(" ii", " deux")
    sanskrit = pose.get("sanskrit", "").replace(" / ", " et ")
    sanskrit = "".join(c for c in unicodedata.normalize("NFD", sanskrit) if not unicodedata.combining(c))
    sanskrit = sanskrit.replace(" II", " deux")
    if pose.get("advanced"):
        # French-led sentence before Sanskrit reduces multilingual language switching.
        title = name + (", en sanskrit " + sanskrit if sanskrit else "")
    else:
        title = (sanskrit + ", " if sanskrit else "") + name
    return "Maintenant, nous allons pratiquer " + title + (", en version douce" if variant == "easy" else "") + ". "

def clips(catalog, yoga, guidance, salutations, transitions):
    found = []
    seen = {}
    for session in catalog["sessions"]:
        for level in ("discrete", "equilibree", "enveloppante"):
            for item in session["scripts"][level]:
                key, text = item["clip"], item["text"].strip()
                if not text or len(text)>1200 or not re.fullmatch(r"[a-z0-9_-]+",key):
                    raise ValueError("Segment audio invalide : "+key)
                if key in seen:
                    if seen[key]!=text: raise ValueError("Collision audio : "+key)
                    continue
                seen[key]=text
                found.append((key,text,"meditation"))
    # Les titres affichés restent inchangés. Pour la voix multilingue,
    # amorcer chaque enregistrement enfant par une phrase française naturelle,
    # jamais un nom isolé : cela réduit les bascules de langue automatiques.
    kid_openings={
        "montagne":"On va grandir comme une montagne. ",
        "soleil":"On va dire bonjour au soleil. ",
        "chat":"On va jouer au petit chat. ",
        "papillon":"On va faire le papillon. ",
        "tortue":"On va se mettre comme une petite tortue. ",
        "etoile":"On va faire une grande étoile. ",
        "ballon":"On va sentir notre petit ballon. ",
        "dodo":"On va faire un petit dodo. ",
        "salut":"On va se dire au revoir. ",
    }
    for pose in catalog.get("kids",{}).get("poses",[]):
        found.append(("kid_"+pose["id"],kid_openings[pose["id"]]+pose["text"],"yoga"))
        found.append(("kid_hold_"+pose["id"],"Tu peux continuer à ton rythme. "+pose["hold"],"yoga"))
    kids=catalog.get("kids",{})
    for route,text in kids.get("routes",{}).items():
        start,end=route.split(">")
        found.append(("kid_transition_"+start+"_"+end,"Et maintenant, "+kid_openings[end][0].lower()+kid_openings[end][1:]+text,"yoga"))
    for key,closing in catalog.get('closings',{}).items():
        found.append(('closing_'+key,closing['text'],closing['kind']))
    # Même identité Vivienne pour les consignes de yoga et les méditations.
    for pose in yoga.get("poses", []) + yoga.get("advancedPoses", []):
        text = (spoken_title(pose) + pose.get("instructions", "") + " " + pose.get("prudence", "")).strip()
        found.append(("pose_" + pose["id"], text, "yoga"))
        progression=guidance.get("poses",{}).get(pose["id"])
        if progression:
            found.append(("prepare_"+pose["id"],
                          spoken_title(pose)+"Préparons cette posture. "+progression["preparation"], "yoga"))
            found.append(("easy_"+pose["id"],
                          spoken_title(pose,"easy")+progression["facile"], "yoga"))
            found.append(("learn_full_"+pose["id"], spoken_title(pose)+pose["instructions"]+" "+progression["respiration"]+" "+progression["alignement"]+" "+progression["prudence"], "yoga"))
            for i, stage in enumerate(progression.get("learningSteps", [])):
                found.append(("learn_stage_"+pose["id"]+"_"+str(i).zfill(2), stage["text"], "yoga"))
            for variant in ("full","easy"):
                found.append(("hold_"+pose["id"]+"_"+variant, progression["hold"][variant], "yoga"))
                coaching=progression["coach"]
                found.append(("coach_setup_"+pose["id"]+"_"+variant, spoken_title(pose,variant)+coaching["setup"][variant],"yoga"))
                for i,text in enumerate(coaching["prompts"][variant]):
                    found.append(("coach_"+pose["id"]+"_"+variant+"_"+str(i),text,"yoga"))
    pose_index = {p["id"]: p for p in yoga["poses"] + yoga.get("advancedPoses", []) + salutations.get("extraPoses", [])}
    for key, variants in transitions["routes"].items():
        start, end = key.split(">")
        for variant in ("full", "easy"):
            found.append(("transition_"+start+"_"+end+"_"+variant, spoken_title(pose_index[end], variant)+variants[variant], "yoga"))
    for pose in salutations.get("extraPoses", []):
        found.append(("pose_" + pose["id"], spoken_title(pose)+pose["instructions"]+" "+pose["prudence"], "yoga"))
    # Les deux voix par étape sont générées en avance, aucune synthèse sur le NAS.
    for routine in salutations.get("routines", [])+yoga.get("sequences", []):
        if routine.get("timedCoaching"):continue
        for i, step in enumerate(routine.get("steps", [])):
            for variant in ("full", "easy"):
                pose_id = step.get("easyPoseId", step["poseId"]) if variant=="easy" else step["poseId"]
                cue = step.get("easyCue" if variant == "easy" else "fullCue") or step.get("cue", "")
                # Sauf dérogation douce (cobra / genoux), la consigne reste identique.
                pose = pose_index[pose_id]
                text = (spoken_title(pose, variant if pose_id != step["poseId"] or step.get("adaptWithVariant") else None)+cue).strip()
                found.append(("salutation_"+routine["id"]+"_"+str(i).zfill(2)+"_"+variant, text, "yoga"))
    for route, parts in guidance.get('kidsBridges', {}).items():
        for i, text in enumerate(parts):
            found.append((f"bridge_{route.replace('>', '_')}_{i}", text, "yoga"))
    for workshop in guidance.get('workshops', []):
        for step in workshop['steps']:
            found.append((step['clip'], step['text'], 'yoga'))
    # Targeted natural French introductions; do not regenerate established clips.
    advanced_ids = {p["id"] for p in yoga.get("advancedPoses", [])}
    found = [(key, ("Tout doucement, " + text[0].lower() + text[1:]) if (key.startswith(("hold_", "coach_")) and not key.startswith("coach_setup_") and any(id in key for id in advanced_ids)) else text, kind) for key,text,kind in found]
    if len(set(k for k, _, _ in found)) != len(found):
        raise ValueError("Segments vocaux en doublon")
    return found

async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--catalog", type=Path, default=Path("static/data/meditations.json"))
    parser.add_argument("--out", type=Path, default=Path("static/voice/vivienne-fr-v11"))
    parser.add_argument("--yoga", type=Path, default=Path("static/data/yoga.json"))
    parser.add_argument("--guidance", type=Path, default=Path("static/data/pose-guidance.json"))
    parser.add_argument("--salutations", type=Path, default=Path("static/data/salutations.json"))
    parser.add_argument("--transitions", type=Path, default=Path("static/data/transitions.json"))
    parser.add_argument("--jobs", type=int, default=3)
    args = parser.parse_args()
    from edge_tts import Communicate
    source = json.loads(args.catalog.read_text(encoding="utf-8"))
    yoga = json.loads(args.yoga.read_text(encoding="utf-8"))
    guidance = json.loads(args.guidance.read_text(encoding="utf-8"))
    salutations = json.loads(args.salutations.read_text(encoding="utf-8"))
    transitions = json.loads(args.transitions.read_text(encoding="utf-8"))
    dest = args.out
    dest.mkdir(parents=True, exist_ok=True)
    lock = asyncio.Semaphore(min(max(args.jobs, 1), 4))
    entries = {}
    try:
        previous = json.loads((dest / "manifest.json").read_text(encoding="utf-8")).get("files", {})
    except (OSError, ValueError):
        previous = {}

    async def render(key, text, kind):
        target = dest / (key + ".mp3")
        async with lock:
            for attempt in range(4):
                try:
                    if (not target.exists() or target.stat().st_size < 2000 or
                        previous.get(key, {}).get("textSha256") != hashlib.sha256(text.encode("utf-8")).hexdigest() or
                        previous.get(key, {}).get("sha256") != sha(target) or
                        previous.get(key, {}).get("rate") != (RATE_MEDITATION if kind == "meditation" else RATE_YOGA)):
                        tmp = target.with_suffix(".tmp.mp3")
                        await Communicate(text=text, voice=VOICE, rate=RATE_MEDITATION if kind == 'meditation' else RATE_YOGA, pitch=PITCH, volume=VOLUME).save(str(tmp))
                        if key == 'closing_sleep':
                            # Fondu doux, sans couper les derniers mots, encodé dans le MP3 (y compris iOS).
                            duration = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(tmp)],text=True).strip())
                            faded = target.with_suffix('.fade.mp3')
                            subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(tmp),'-af',f"volume=0.95-0.30*min(t/{duration:.3f}\\,1):eval=frame",'-codec:a','libmp3lame','-q:a','3',str(faded)],check=True)
                            faded.replace(tmp)
                        tmp.replace(target)
                    if target.stat().st_size < 2000:
                        raise ValueError("Fichier audio vide : " + key)
                    break
                except Exception:
                    if attempt == 3:
                        raise
                    await asyncio.sleep(1 + attempt)
        entries[key] = {
            "src": target.name, "sha256": sha(target),
            "bytes": target.stat().st_size, 
            "textSha256": hashlib.sha256(text.encode("utf-8")).hexdigest(),
            "durationSeconds": float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(target)],text=True).strip()),
            "kind": kind, "rate": RATE_MEDITATION if kind == "meditation" else RATE_YOGA
        }

    await asyncio.gather(*(render(k, t, kind) for k, t, kind in clips(source, yoga, guidance, salutations, transitions)))
    # Remove obsolete clips from a reused directory: every physical file is referenced.
    for path in dest.glob("*.mp3"):
        if path.stem not in entries:
            path.unlink()
    manifest = {
        "format": "sichosana-voice-pack", "packId": dest.name,
        "locale": "fr-FR", "voiceId": VOICE, "rateYoga": RATE_YOGA,
        "rateMeditation": RATE_MEDITATION,
        "pitch": PITCH, "volume": VOLUME,
        "sourceIdentity": "ResurGo_Fitness Running female coach v2",
        "status": "candidate-awaiting-damien-audition",
        "catalogSha256": sha(args.catalog), "yogaCatalogSha256": sha(args.yoga),
        "guidanceSha256": sha(args.guidance), "salutationsSha256": sha(args.salutations),
        "transitionsSha256": sha(args.transitions),
        "files": dict(sorted(entries.items()))
    }
    (dest / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(len(entries), "segments audio générés")

if __name__ == "__main__":
    asyncio.run(main())
