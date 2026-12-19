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
    folder=ROOT/'static/voice/vivienne-fr-v11'
    m=load(folder/'manifest.json')
    assert m['packId']=='vivienne-fr-v11' and m['voiceId']==mod.VOICE and m['locale']=='fr-FR'
    assert m['rateYoga']==mod.RATE_YOGA and m['rateMeditation']==mod.RATE_MEDITATION
    assert set(expected)==set(m['files'])
    assert {p.stem for p in folder.glob('*.mp3')}==set(expected)
    assert int(m['rateMeditation'].rstrip('%')) < int(m['rateYoga'].rstrip('%'))
    for key,(text,kind) in expected.items():
        item=m['files'][key]
        assert item['src']==key+'.mp3' and item['kind']==kind and item['textSha256']==sha(text.encode()),key
        assert 0 < item['durationSeconds'] < 180,key
        assert item['rate']==(mod.RATE_MEDITATION if kind=='meditation' else mod.RATE_YOGA),key
        b=(folder/item['src']).read_bytes()
        assert len(b)>=2000 and sha(b)==item['sha256'] and item['bytes']==len(b),key
        assert b.startswith((b'ID3',b'\xff')),key
    # La correction enfants ne doit pas modifier la voix adulte ou méditative.
    prior=load(ROOT/'static/voice/vivienne-fr-v9/manifest.json')['files']
    for key,item in m['files'].items():
        old=prior.get(key)
        if old and item['textSha256']==old['textSha256'] and item['rate']==old['rate']:
            assert item['sha256']==old['sha256'],key
        if key.startswith('kid_'):
            assert old and item['sha256']==old['sha256'],key
        if key.startswith(('coach_setup_','transition_')):
            assert item['durationSeconds']<20,key
        elif key.startswith('coach_'):
            assert item['durationSeconds']<29,key
    for key,item in m['files'].items():
        if key.startswith('bridge_'): assert item['durationSeconds'] < 15,key
        if key.startswith('atelier_'): assert item['durationSeconds'] < 39,key
    stages=load(data/'pose-guidance.json')['poses']['svarga-dvijasana']['learningSteps']
    for i,stage in enumerate(stages):
        assert m['files']['learn_stage_svarga-dvijasana_'+str(i).zfill(2)]['durationSeconds'] <= stage['seconds']-1, stage['title']
    catalog=load(data/'meditations.json')
    assert set(catalog['closings'])=={'yoga','kids','learning','awake','sleep'}
    for key in catalog['closings']:
        assert 0 < m['files']['closing_'+key]['durationSeconds'] < 75,key
    assert all(s['closing'] in ('awake','sleep') for s in catalog['sessions'])
    for s in catalog['sessions']:
        for level,items in s['scripts'].items():
            assert sum(i['seconds'] for i in items)==s['minutes']*60,(s['id'],level)
            assert all(i['seconds']<=s.get('guideIntervals',catalog['guideIntervals'])[level] for i in items)
            assert all(m['files'][i['clip']]['durationSeconds']<=i['seconds']-1 for i in items),(s['id'],level)
    for p in catalog['kids']['poses']:
        assert m['files']['kid_'+p['id']]['durationSeconds']<20,p['id']
        assert m['files']['kid_hold_'+p['id']]['durationSeconds']<30,p['id']
    for route in catalog['kids']['routes']:
        assert m['files']['kid_transition_'+route.replace('>','_')]['durationSeconds']<20,route
    print('VOICE_V11_OK',len(expected),'clips, identité, textes et empreintes')
if __name__=='__main__':verify()
