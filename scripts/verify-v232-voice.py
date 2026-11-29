#!/usr/bin/env python3
"""Porte de livraison v2.3.1 : aucun ancien MP3 accepté comme nouveau pack."""
import hashlib, importlib.util, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def load(p):return json.loads(p.read_text(encoding='utf-8'))
def sha(b):return hashlib.sha256(b).hexdigest()
def verify():
    spec=importlib.util.spec_from_file_location('voice_generator',ROOT/'scripts/generate-voice-pack.py')
    mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
    data=ROOT/'static/data'
    expected={k:(t,kind) for k,t,kind in mod.clips(*(load(data/f) for f in ('meditations.json','yoga.json','pose-guidance.json','salutations.json','transitions.json')))}
    folder=ROOT/'static/voice/vivienne-fr-v9'
    m=load(folder/'manifest.json')
    assert m['packId']=='vivienne-fr-v9' and m['voiceId']==mod.VOICE and m['locale']=='fr-FR'
    assert m['rateYoga']==mod.RATE_YOGA and m['rateMeditation']==mod.RATE_MEDITATION
    assert set(expected)==set(m['files'])
    assert {p.stem for p in folder.glob('*.mp3')}==set(expected)
    assert m['rateYoga']==m['rateMeditation']
    for key,(text,kind) in expected.items():
        item=m['files'][key]
        assert item['src']==key+'.mp3' and item['kind']==kind and item['textSha256']==sha(text.encode()),key
        assert 0 < item['durationSeconds'] < 180,key
        assert item['rate']==(mod.RATE_MEDITATION if kind=='meditation' else mod.RATE_YOGA),key
        b=(folder/item['src']).read_bytes()
        assert len(b)>=2000 and sha(b)==item['sha256'] and item['bytes']==len(b),key
        assert b.startswith((b'ID3',b'\xff')),key
    # La correction enfants ne doit pas modifier la voix adulte ou méditative.
    prior=load(ROOT/'static/voice/vivienne-fr-v8/manifest.json')['files']
    for key,item in m['files'].items():
        if not key.startswith('kid_') or item['textSha256']==prior[key]['textSha256']:
            assert item['sha256']==prior[key]['sha256'],key
        if key.startswith('kid_'):
            assert 'super' not in expected[key][0].lower(),key
            assert 'miaou' not in expected[key][0].lower(),key
    for key in ('kid_hold_montagne','kid_hold_soleil','kid_hold_chat','kid_salut','kid_hold_salut'):
        assert m['files'][key]['textSha256']!=prior[key]['textSha256'],key
    catalog=load(data/'meditations.json')
    for s in catalog['sessions']:
        for level,items in s['scripts'].items():
            assert sum(i['seconds'] for i in items)==s['minutes']*60,(s['id'],level)
            assert all(i['seconds']<=catalog['guideIntervals'][level] for i in items)
            assert all(m['files'][i['clip']]['durationSeconds']<=i['seconds']-1 for i in items),(s['id'],level)
    for p in catalog['kids']['poses']:
        assert m['files']['kid_'+p['id']]['durationSeconds']<20,p['id']
        assert m['files']['kid_hold_'+p['id']]['durationSeconds']<30,p['id']
    for route in catalog['kids']['routes']:
        assert m['files']['kid_transition_'+route.replace('>','_')]['durationSeconds']<20,route
    print('VOICE_V9_OK',len(expected),'clips, identité, textes et empreintes')
if __name__=='__main__':verify()
