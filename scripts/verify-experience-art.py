#!/usr/bin/env python3
"""Build once in CI from explicit sources and verify all local files offline."""
import json,zipfile,sys,hashlib,io,time,re
from html.parser import HTMLParser
from urllib.parse import urlsplit,urlunsplit
from urllib.request import Request,urlopen
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def load(p):return json.loads((root/'static/data'/p).read_text(encoding='utf-8'))
def digest(b):return hashlib.sha256(b).hexdigest()
data=load('meditations.json'); sources=load('experience-sources.json')
ids={'yoga-'+r['id'] for r in load('yoga.json')['routines']+load('salutations.json')['routines']}|{'med-'+r['id'] for r in data['sessions']}|{'kid-'+p['id'] for p in data['kids']['poses']}
kids=sources['kids']; photos=sources['photos']
assert set(kids)|set(photos)==ids and not set(kids)&set(photos)
assert len({p['source'] for p in photos.values()})==len(photos)
folder=root/'static/media/experience'
manifest_path=root/'static/data/experience-art.json'
archive=root/'SichoSana_enfants_v232.zip'
class Meta(HTMLParser):
    def __init__(self):super().__init__();self.image=None
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='meta' and a.get('property')=='og:image':self.image=a.get('content')
def download(url,limit):
    req=Request(url,headers={'User-Agent':'SichoSana/2.3.2 (wellness application; licensed images)','Accept':'*/*'})
    with urlopen(req,timeout=35) as r:
        host=urlsplit(r.geturl()).hostname or ''
        if host not in ('unsplash.com','images.unsplash.com','plus.unsplash.com'):raise ValueError('Hôte inattendu : '+host)
        if host=='plus.unsplash.com':raise ValueError('Photo Unsplash+ exclue')
        b=r.read(limit+1)
        if len(b)>limit:raise ValueError('Fichier trop volumineux')
        return b
def build_photo(item,out):
    from PIL import Image,ImageOps,ImageFilter
    Image.MAX_IMAGE_PIXELS=40_000_000
    source=item['source']
    assert urlsplit(source).hostname=='unsplash.com'
    assert re.fullmatch(r'[A-Za-z0-9_-]{11}',item['photoId'])
    errors=[]
    for attempt in range(3):
        try:
            parser=Meta()
            try:
                parser.feed(download(source,8_000_000).decode('utf-8','replace'))
                u=urlsplit(parser.image or '')
                if u.hostname!='images.unsplash.com':raise ValueError('Image publique non disponible')
                direct=urlunsplit((u.scheme,u.netloc,u.path,'auto=format&w=1600&q=85',''))
                raw=download(direct,12_000_000)
            except Exception:
                raw=download('https://unsplash.com/photos/'+item['photoId']+'/download?force=true&w=1600',12_000_000)
            with Image.open(io.BytesIO(raw)) as original:
                image=ImageOps.exif_transpose(original).convert('RGB')
            if min(image.size)<250:raise ValueError('Résolution insuffisante')
            size=(1000,426)
            if item.get('contain'):
                bg=ImageOps.fit(image,size).filter(ImageFilter.GaussianBlur(24))
                fg=ImageOps.contain(image,size)
                bg.paste(fg,((size[0]-fg.width)//2,(size[1]-fg.height)//2))
                image=bg
            else:
                image=ImageOps.fit(image,size,centering=(.5,.5))
            image.save(out,'WEBP',quality=87,method=6)
            return
        except Exception as e:
            errors.append(str(e));time.sleep(2+attempt)
    raise RuntimeError('Téléchargement impossible : '+source+' / '+'; '.join(errors))
if '--prepare' in sys.argv:
    folder.mkdir(parents=True,exist_ok=True)
    if archive.is_file():
        with zipfile.ZipFile(archive) as z:
            expected={'static/media/experience/'+k+'.webp' for k in kids}
            assert len(z.namelist())==len(expected) and set(z.namelist())==expected
            for name in expected:
                assert z.getinfo(name).file_size<3_000_000
                b=z.read(name)
                assert digest(b)==kids[Path(name).stem],name
                (folder/Path(name).name).write_bytes(b)
    for k,sha in kids.items():
        assert digest((folder/(k+'.webp')).read_bytes())==sha,k
    try:previous=json.loads(manifest_path.read_text(encoding='utf-8')).get('files',{})
    except (ValueError,OSError):previous={}
    for k,item in photos.items():
        p=folder/(k+'.webp')
        if not (p.is_file() and previous.get(k)==digest(p.read_bytes())):
            print('PHOTO',k,flush=True)
            build_photo(item,p)
    manifest_path.write_text(json.dumps({'schemaVersion':1,'files':{k:digest((folder/(k+'.webp')).read_bytes()) for k in sorted(ids)}},indent=2)+'\n',encoding='utf-8')
manifest=load('experience-art.json')
assert set(manifest['files'])==ids
assert len(set(manifest['files'].values()))==len(ids)
for k in ids:
    b=(folder/(k+'.webp')).read_bytes()
    assert len(b)>1000 and b[:4]==b'RIFF' and b[8:12]==b'WEBP' and digest(b)==manifest['files'][k],k
    assert int.from_bytes(b[4:8],'little')+8==len(b),k
    if k in kids:assert digest(b)==kids[k],k
print('EXPERIENCE_ART_OK',len(ids))
