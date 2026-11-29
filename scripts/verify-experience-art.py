#!/usr/bin/env python3
"""Required experience artwork, extracted from the user-uploaded archive."""
import json,zipfile,sys,hashlib
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def load(p):return json.loads((root/'static/data'/p).read_text())
data=load('meditations.json')
ids={'yoga-'+r['id'] for r in load('yoga.json')['routines']+load('salutations.json')['routines']}|{'med-'+r['id'] for r in data['sessions']}|{'kid-'+p['id'] for p in data['kids']['poses']}
folder=root/'static/media/experience'
manifest=load('experience-art.json')
assert set(manifest['files'])==ids
archive=root/'SichoSana_experience_v232.zip'
if '--extract' in sys.argv and archive.is_file():
    with zipfile.ZipFile(archive) as z:
        expected={'static/media/experience/'+k+'.webp' for k in ids}
        assert len(z.namelist())==len(expected) and set(z.namelist())==expected
        folder.mkdir(parents=True,exist_ok=True)
        for name in expected:
            assert z.getinfo(name).file_size<3000000
            b=z.read(name)
            assert hashlib.sha256(b).hexdigest()==manifest['files'][Path(name).stem]
            (folder/Path(name).name).write_bytes(b)
for k in ids:
    b=(folder/(k+'.webp')).read_bytes()
    assert b[:4]==b'RIFF' and b[8:12]==b'WEBP' and hashlib.sha256(b).hexdigest()==manifest['files'][k]
print('EXPERIENCE_ART_OK',len(ids))
