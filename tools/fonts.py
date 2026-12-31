# 화면에 나오는 글자만 남겨 글꼴을 줄인다. 문구를 바꾼 뒤 다시 돌린다: python3 tools/fonts.py (pip install fonttools brotli)
# 글꼴: Do Hyeon, Noto Sans KR (둘 다 SIL Open Font License, Google Fonts)
import glob, os, subprocess, urllib.request
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); out = root + '/public/fonts'; tmp = root + '/.fonts'
os.makedirs(out, exist_ok=True); os.makedirs(tmp, exist_ok=True)
text = ''.join(sorted({c for f in glob.glob(root + '/public/*.js') + glob.glob(root + '/public/*.html') + [root + '/worker.js'] for c in open(f, encoding='utf8').read() if ord(c) > 31} | {chr(i) for i in range(32, 127)}))
open(tmp + '/text.txt', 'w', encoding='utf8').write(text)
base = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
for name, path in [('title', 'dohyeon/DoHyeon-Regular.ttf'), ('body', 'notosanskr/NotoSansKR%5Bwght%5D.ttf')]:
    src = f'{tmp}/{name}.ttf'
    if not os.path.exists(src): urllib.request.urlretrieve(base + path, src)
    if name == 'body':
        subprocess.run(['fonttools', 'varLib.instancer', src, 'wght=400:700', '-o', f'{tmp}/b.ttf', '-q'], check=True); src = f'{tmp}/b.ttf'
    subprocess.run(['pyftsubset', src, f'--text-file={tmp}/text.txt', '--flavor=woff2', '--layout-features=*', f'--output-file={out}/{name}.woff2'], check=True)
    print(name, os.path.getsize(f'{out}/{name}.woff2') // 1024, 'KB')
    open(f'{out}/OFL-{name}.txt', 'wb').write(urllib.request.urlopen(base + path.split('/')[0] + '/OFL.txt').read())
