# 위키미디어 공용에서 받은 원본을 잘라 public/snd/의 소리를 만든다: python3 tools/sound.py <원본이 있는 폴더>  (ffmpeg, numpy 필요)
# 원본 주소와 저작자는 public/snd/SOURCES.txt
import subprocess, sys, os
import numpy as np
src, out, RATE = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/snd'), 32000
# 이름: (원본, 시작 초, 길이, 낮은 소리를 자를 주파수, 앞 페이드, 뒤 페이드, 비트레이트)
CUTS = {
  'gull1': ('Gull_1.ogg', 6.25, 2.8, 600, .1, .3, '48k'),
  'gull2': ('Gull_1.ogg', 10.6, 2.8, 600, .1, .3, '48k'),
  'toot': ('WWS_SteamWhistle.ogg', 5.25, 2.1, 150, .08, .5, '64k'),
  'whistle': ('WWS_SteamWhistle.ogg', .35, 3.9, 150, .1, 1.2, '64k'),
  'engine': ('Steam_engine.ogg', 30, 2.4, 110, .12, .9, '64k'),
  'card': ('Book_paper_pages_assorted.ogg', 6.9, .7, 200, .02, .15, '64k'),
  'page': ('Turning_a_page.ogg', 1.08, 1.4, 150, .03, .2, '64k'),
  'click': ('Clickick_switch.ogg', .05, .16, 120, .004, .05, '64k'),
  'bell': ('Striking_a_bell_15cm_large.ogg', 32.15, 2.6, 200, .004, 1.8, '64k'),
  'gong': ('Gong_or_bell_vibrant.ogg', .22, 3, 60, .004, 1.8, '64k'),
  'clap': ('Applause_i.ogg', 1.4, 5, 250, .15, 2.4, '64k'),
}
def load(f, at, sec, cut): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(at), '-t', str(sec), '-i', f'{src}/{f}', '-ac', '1', '-ar', str(RATE), '-af', f'highpass=f={cut},highpass=f={cut}', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, 'f4').copy()
def save(name, a, rate):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', f'{out}/{name}.mp3'], input=(a * .7 / abs(a).max()).astype('f4').tobytes(), check=True)
    print(name, round(len(a) / RATE, 2), '초', os.path.getsize(f'{out}/{name}.mp3') // 1024, 'KB')
for name, (f, at, sec, cut, i, o, rate) in CUTS.items():
    a = load(f, at, sec, cut); n, m = int(i * RATE), int(o * RATE)
    a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m) ** 2; save(name, a, rate)
# 파도: 끝 3초를 앞 3초와 겹쳐 이음매를 없앤다. 뒤에 처음 0.3초를 덧붙여 어디서 이어도 같은 소리가 된다 (sound.js의 loop)
a, x = load('Oceanwavescrushing.ogg', 30, 27, 80), 3 * RATE; t = np.linspace(0, np.pi / 2, x)
a[:x] = a[:x] * np.sin(t) + a[-x:] * np.cos(t); a = a[:-x]; save('waves', np.concatenate([a, a[:int(.3 * RATE)]]), '56k')
