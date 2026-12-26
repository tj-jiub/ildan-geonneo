"""찍은 그림을 한 장으로. python scripts/sheet.py 결과.jpg 이름..."""
import sys; from PIL import Image
o, n = sys.argv[1], sys.argv[2:]; W, H = 960, 540; s = Image.new('RGB', (W * 2, H * ((len(n) + 1) // 2)))
for i, x in enumerate(n): s.paste(Image.open(f'.shots/{x}.png').convert('RGB').resize((W, H)), ((i % 2) * W, (i // 2) * H))
s.save(f'.shots/{o}', quality=88)
