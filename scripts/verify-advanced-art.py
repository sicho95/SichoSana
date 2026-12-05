#!/usr/bin/env python3
"""Verify six new images without weakening the original 73/58 and 14-variant gates."""
import hashlib, json, struct, sys, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'static/data/advanced-art.json').read_text())
yoga=json.loads((ROOT/'static/data/yoga.json').read_text())
ids={p['id'] for p in yoga['advancedPoses']}
assert set(manifest['files'])==ids|{i+'-easy' for i in ids}
expected={}
for name,entry in manifest['files'].items():
    expected['static/media/advanced/'+name+'.png']=entry['pngSha256']
    expected['static/media/compat/advanced/'+name+'.jpg']=entry['jpgSha256']
archive=ROOT/'SichoSana_r8_advanced_art.zip'
if '--extract' in sys.argv and archive.is_file():
    with zipfile.ZipFile(archive) as z:
        names=z.namelist()
        assert len(names)==len(set(names))==len(expected)+1
        assert set(names)==set(expected)|{'static/data/advanced-art.json'}
        assert json.loads(z.read('static/data/advanced-art.json'))==manifest
        for path,sha in expected.items():
            assert z.getinfo(path).file_size<4_000_000,path
            b=z.read(path)
            assert hashlib.sha256(b).hexdigest()==sha,path
            dest=ROOT/path
            dest.parent.mkdir(parents=True,exist_ok=True)
            dest.write_bytes(b)
for path,sha in expected.items():
    p=ROOT/path
    assert p.is_file(),f'Illustration manquante: {path} (archive {archive.name})'
    b=p.read_bytes()
    assert hashlib.sha256(b).hexdigest()==sha,path
    if path.endswith('.png'):
        assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(1200,900),path
    else:
        assert b[:2]==b'\xff\xd8' and b[-2:]==b'\xff\xd9',path
print('ADVANCED_ART_OK: 6 PNG et 6 JPEG; validation anatomique humaine distincte.')
