#!/usr/bin/env python3
"""JPEG RGB baseline, locaux, issus uniquement des illustrations validées."""
import hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
STATIC=ROOT/'static'
def load(p):return json.loads(p.read_text(encoding='utf-8'))
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
original=load(STATIC/'data/original-art.json')
ids=set(original['files'])-set(original['aliases'])
variants=load(STATIC/'data/variant-art.json')['files']
experience=load(STATIC/'data/experience-art.json')['files']
sources={**{'original/'+i:STATIC/'media/original'/(i+'.png') for i in ids},**{'variants/'+i:STATIC/'media/variants'/(i+'.png') for i in variants},**{'experience/'+i:STATIC/'media/experience'/(i+'.webp') for i in experience}}
assert len(sources)==101
manifest=STATIC/'data/compat-art.json'
if '--prepare' in sys.argv:
    from PIL import Image,ImageOps
    entries={}
    for key,source in sorted(sources.items()):
        target=STATIC/'media/compat'/(key+'.jpg')
        target.parent.mkdir(parents=True,exist_ok=True)
        with Image.open(source) as raw:
            image=ImageOps.exif_transpose(raw).convert('RGBA')
            image.thumbnail((1400,1400),Image.Resampling.LANCZOS)
            rgb=Image.new('RGB',image.size,(249,247,241))
            rgb.paste(image,mask=image.getchannel('A'))
            rgb.save(target,'JPEG',quality=90,progressive=False,optimize=True)
        with Image.open(target) as check:
            check.load()
            assert check.format=='JPEG' and check.mode=='RGB' and not check.info.get('progressive'),key
            entries[key]={'sourceSha256':sha(source),'sha256':sha(target),'width':check.width,'height':check.height}
    manifest.write_text(json.dumps({'schemaVersion':1,'files':entries},indent=2)+'\n',encoding='utf-8')
entries=load(manifest)['files']
assert set(entries)==set(sources)
for key,source in sources.items():
    path=STATIC/'media/compat'/(key+'.jpg')
    data=path.read_bytes()
    item=entries[key]
    assert data.startswith(b'\xff\xd8') and data.endswith(b'\xff\xd9') and len(data)>1000,key
    assert sha(source)==item['sourceSha256'] and sha(path)==item['sha256'],key
    assert 0<item['width']<=1400 and 0<item['height']<=1400,key
print('COMPAT_JPEG_OK',len(entries))
