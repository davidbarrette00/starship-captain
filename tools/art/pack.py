# Cuts the renders into the sprite sheets the game loads. usage: pack.py RENDERS ../../img
import sys; from PIL import Image
I, O = sys.argv[1:3]; o = lambda n: Image.open(f'{I}/{n}.png').convert('RGBA'); save = lambda im, n, q=82: im.save(f'{O}/{n}.webp', quality=q, method=6, alpha_quality=92)
def cut(im, cx, cy, w, h): x, y = round(cx - w / 2), round(cy - h / 2); return im.crop((x, y, x + round(w), y + round(h)))
C = 224; M = 14 # one compartment, and the margin kept around it
a = Image.new('RGBA', (8 * (C + 2 * M), 4 * (C + 2 * M)))
for s, n in enumerate(('me', 'foe')):
    im = o('rooms_' + n)
    for i in range(16): a.paste(cut(im, (i % 8 + .5) * 1.6 * C, (i // 8 + .5) * 1.6 * C, C + 2 * M, C + 2 * M), (i % 8 * (C + 2 * M), (s * 2 + i // 8) * (C + 2 * M)))
save(a, 'rooms')
a = Image.new('RGBA', (5 * C, 4 * C)) # turrets: one wide, two long, centred on their pivot
for s, n in enumerate(('me', 'foe')):
    im = o('turrets_' + n)
    for i in range(5): a.paste(cut(im, (i * 2 + 1) * C, C, C, 2 * C), (i * C, s * 2 * C))
save(a, 'turrets')
a = Image.new('RGBA', (8 * (C + 4), 4 * (C + 4)))
for s, n in enumerate(('me', 'foe')):
    im = o('hull_' + n)
    for i in range(16): a.paste(cut(im, (i % 4 + .5) * 3 * C, (i // 4 + .5) * 3 * C, C + 4, C + 4), (i % 8 * (C + 4), (s * 2 + i // 8) * (C + 4)))
save(a, 'hull')
im = o('planets'); w = im.width / 6
for i, n in enumerate(('dust', 'moss', 'ice', 'ember', 'violet', 'home')): save(im.crop((round(i * w), 0, round((i + 1) * w), im.height)), n, 80)
im = o('things'); w = im.width / 3
for i, n in enumerate(('station', 'hulk', 'gate')): save(im.crop((round(i * w), 0, round((i + 1) * w), im.height)), n, 82)
for i in range(4): save(o(f'sky{i}').convert('RGB'), f'sky{i}', 72)
save(o('dock').convert('RGB'), 'dock', 78); save(o('boom'), 'boom', 76)
