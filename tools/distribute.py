"""Build a deterministic source archive or a portable local delivery.

Run from the project root with Python 3.11+. Production assets are included.
The optional --complete bundle also requires the verified walk and film.
"""
import argparse
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED, ZIP_STORED

BASENAME='Island-Westbound'
SOURCE=BASENAME+'-source.zip'
COMPLETE=BASENAME+'-complete.zip'
PLAYER=BASENAME+'.html'
MOVIE=BASENAME+'-preview.mp4'

def files(directory,extensions):
    for f in Path(directory).rglob('*'):
        if f.is_file() and f.suffix in extensions and not f.is_symlink() and '__pycache__' not in f.parts:
            yield f

def source():
    yield from map(Path,('package.json','package-lock.json','index.html','vite.config.js','README.md','.gitignore'))
    yield from files('src',{'.js','.css','.dat'})
    yield from files('tools',{'.md','.js','.mjs','.py','.html'})
    yield from files('docs',{'.md','.csv','.json'})
    yield from files('public',{'.webp','.hdr','.jpg','.bin','.pack','.json','.txt'})
    for name in ('campaigns','shelves','interiors','variants'):
        yield Path('refs/shops/'+name+'.png')
    yield Path('review/irradiance1.bin')

def delivery():
    yield from source()
    yield from map(Path,(PLAYER,MOVIE))
    yield from files('evidence',{'.html','.webp','.jpg','.txt','.json','.csv'})

def digest(file):
    with file.open('rb') as fp:
        return hashlib.file_digest(fp,'sha256').hexdigest()

def write(name,inputs):
    items=sorted(set(inputs))
    for f in items:
        if not f.is_file() or not f.resolve().is_relative_to(Path.cwd()) or f.is_absolute() or '..' in f.parts:
            raise ValueError('Invalid archive entry '+str(f))
    target=Path(name)
    temp=target.with_suffix('.building')
    with ZipFile(temp,'w') as archive:
        for f in items:
            info=ZipInfo(BASENAME+'/'+f.as_posix(),date_time=(2026,12,17,0,0,0))
            info.create_system=3
            info.external_attr=0o100644 << 16
            info.compress_type=ZIP_STORED if f.suffix in {'.webp','.jpg','.png','.mp4','.zip'} else ZIP_DEFLATED
            archive.writestr(info,f.read_bytes(),compresslevel=6)
    with ZipFile(temp) as archive:
        for f in items:
            with archive.open(BASENAME+'/'+f.as_posix()) as fp:
                if hashlib.file_digest(fp,'sha256').hexdigest()!=digest(f):
                    raise ValueError('Archive mismatch '+str(f))
    temp.replace(target)
    print(name,len(items),'members',target.stat().st_size,'bytes',digest(target),flush=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--complete',action='store_true',help='Add the walk, offline review gallery and MP4 to a second archive')
    args=parser.parse_args()
    if not Path('docs/review.md').exists() or not Path('public/sky.hdr').exists():
        raise SystemExit('Run this from the source root.')
    write(SOURCE,source())
    if not args.complete:return
    report=json.loads(Path('evidence/traversal/run.json').read_text(encoding='utf-8-sig'))
    movie=json.loads(Path('evidence/movie.json').read_text(encoding='utf-8-sig'))
    jog=Path('evidence/jog/run.json')
    current=json.loads(jog.read_text(encoding='utf-8-sig')) if jog.exists() else report
    if not report['completed'] or not current['completed'] or current['fileSHA256']!=digest(Path(PLAYER)):
        raise ValueError('Check the production walk before archiving.')
    if movie['sha256']!=digest(Path(MOVIE)):
        raise ValueError('The movie has changed since verification.')
    guide=Path('evidence/index.html').read_text(encoding='utf-8-sig')
    if '"completed":true' not in guide or (jog.exists() and '"jogComplete":true' not in guide):
        raise ValueError('Regenerate the review page after the walk finishes.')
    write(COMPLETE,delivery())
    payload=''.join(digest(Path(name))+'  '+name+'\n' for name in (PLAYER,MOVIE,SOURCE,COMPLETE,'evidence/index.html'))
    Path('SHA256SUMS.txt').write_text(payload,encoding='ascii')

if __name__=='__main__': main()

