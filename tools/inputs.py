"""Verify optional compiler inputs, fetching only when requested by --fetch.
Never overwrites a local file. Requires Python 3.11+.
"""
from argparse import ArgumentParser
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import urllib.request

def hash_of(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def main(args):
    manifest=json.loads(Path('docs/inputs.json').read_text(encoding='utf-8-sig'))
    missing=[]
    for name,item in manifest.items():
        if item['group']!=args.group and args.group!='all':
            continue
        out=Path(name)
        if not out.exists() and args.fetch:
            out.parent.mkdir(parents=True,exist_ok=True)
            print('Fetching',name,item['bytes'],'bytes',flush=True)
            tmp=None
            try:
                with tempfile.NamedTemporaryFile(dir=out.parent,delete=False) as f:
                    tmp=Path(f.name)
                    with urllib.request.urlopen(item['url'],timeout=90) as response:
                        shutil.copyfileobj(response,f)
                if hash_of(tmp)==item['sha256']:
                    with out.open('xb') as target, tmp.open('rb') as src:
                        shutil.copyfileobj(src,target)
                elif item['group']=='route':
                    print('Transit feed changed. Use docs/tram-stops.csv for the original calibration.')
                else:
                    print('Hash mismatch for',name)
            finally:
                if tmp is not None:tmp.unlink(missing_ok=True)
        ok=out.exists() and hash_of(out)==item['sha256']
        if not ok:missing.append(name)
        print('OK' if ok else 'Missing or different', name)
    if missing:
        raise SystemExit('Unmatched sources. The packaged runtime does not require compiler inputs.')

if __name__=='__main__':
    p=ArgumentParser(description=__doc__)
    p.add_argument('group',choices=('all','cast','route','sky'))
    p.add_argument('--fetch',action='store_true',help='Download missing files and verify SHA-256')
    main(p.parse_args())

