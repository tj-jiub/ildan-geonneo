"""assets/ph 의 그림을 게임용 webp 로 줄인다. python scripts/tex.py"""
from PIL import Image; from pathlib import Path
R = Path(__file__).resolve().parent.parent
for n, s in {'bi_stretch_nor': 512, 'brown_leather_nor': 512, 'metal_plate_nor': 512, 'plywood_nor': 512, 'plywood_diff': 1024, 'concrete_wall_008_nor': 512, 'concrete_wall_008_diff': 512, 'rubberized_track_nor': 1024}.items():
    o = R / 'public/tex' / f'{n}.webp'; Image.open(R / 'assets/ph' / f'{n}.jpg').convert('RGB').resize((s, s), Image.LANCZOS).save(o, quality=86 if 'nor' in n else 80); print(n, o.stat().st_size // 1024, 'KB')
