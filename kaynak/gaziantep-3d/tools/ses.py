"""Ses efektleri: npm game-sound-effects (sesler CC0: Kenney, OpenGameArt, FSD50K) -> client/public/ses/sesler.json (ad: base64 mp3)."""
import re, json, sys
from pathlib import Path
SRC = Path(sys.argv[1] if len(sys.argv) > 1 else 'kaynak/ses'); OUT = Path(__file__).resolve().parent.parent / 'client/public/ses'
L = {'trafik': 'freesound/traffic-5', 'kalabalik': 'opengameart/crowd-1', 'ruzgar': 'opengameart/wind-4', 'bocek': 'opengameart/crickets-2', 'kayma': 'freesound/tire_skid-2', 'mars': 'opengameart/car_start-1', 'kapi1': 'rpg-audio/doorClose_1', 'kapi2': 'rpg-audio/doorClose_4',
     **{f'kus{i}': f'opengameart/bird-{i}' for i in (1, 2, 3, 4)}, **{f'carpma{i}': f'opengameart/car_crash-{i}' for i in (1, 2)}, **{f'kedi{i}': f'opengameart/cat-{i}' for i in (1, 2, 3)}, **{f'kopek{i}': f'opengameart/dog-{i}' for i in range(1, 6)}, **{f'adim{i}': f'impact-sounds/footstep_concrete_00{i}' for i in range(5)}, **{f'cim{i}': f'impact-sounds/footstep_grass_00{i}' for i in range(5)}}
o = {}
for k, f in L.items():
    p = SRC / (f + '.js'); p = p if p.exists() else next(SRC.glob('*/' + f.split('/')[1] + '.js')); o[k] = re.search(r'= "([A-Za-z0-9+/=]+)"', p.read_text())[1]
OUT.mkdir(parents=True, exist_ok=True); (OUT / 'sesler.json').write_text(json.dumps(o)); print(len(o), (OUT / 'sesler.json').stat().st_size // 1024, 'KB')
