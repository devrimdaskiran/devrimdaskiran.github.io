"""data/hayvan dokularını 512 piksel webp yapar: python3 tools/hayvan3d/doku.py"""
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parents[2]; O = R / 'data/hayvan3d'; O.mkdir(parents=True, exist_ok=True)
for ad, f in dict(aslan='animal_lion.png', disiaslan='animal_lioness.png', kaplan='animal_tiger.png', ayi='animal_bear_brown.png', kurt='animal_wolf_grey.png', zurafa='animal_giraffe.png', zebra='animal_zebra.dds', deve='animal_camel_a.png', ceylan='animal_gazelle_02.dds', geyik='animal_deer_01.png', at='horse_bay_02.png', fil='animal-elephant-asian-base.png', suaygiri='fauna_hippopotamus_01.png', timsah='animal_crocodile.png', kopek='mastiff_b_01.png', kopek2='mastiff_b_02.png', tavus='animal_peacock.png', keci='animal_goat.png', gergedan='animal_rhino.png').items():
    m = Image.open(R / 'data/hayvan' / f); a = m.convert('RGBA'); lo = a.getchannel('A').getextrema(); s = min(1, 512 / max(a.size)); k = a if ad == 'tavus' else a.convert('RGB'); k.resize((round(a.width * s), round(a.height * s)), Image.LANCZOS).save(O / f'{ad}.webp', quality=86, method=6); print(ad, m.size, 'alfa', lo)
