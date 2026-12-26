"""장애물과 무대 소품을 만들어 public/models/props.glb 로 뽑는다. 실행: node scripts/model.mjs
좌표는 게임 기준(x 왼쪽, y 위, z 앞)으로 적고 at() 이 블렌더 좌표로 바꾼다. 재질은 이름만 정하고(무늬.색) 그림은 게임에서 입힌다(src/look.js)."""
import bpy, bmesh, math, random
from pathlib import Path
from mathutils import Vector, Matrix
ROOT = Path(__file__).resolve().parent.parent; random.seed(4)
bpy.ops.wm.read_factory_settings(use_empty=True)
C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # 게임 → 블렌더
pi = math.pi
def mat(n):
    m = bpy.data.materials.get(n)
    if not m: m = bpy.data.materials.new(n); m.use_nodes = True
    return m
class P:
    """부품을 모아 물건 하나로 만든다"""
    def __init__(s, name): s.n = name; s.o = []
    def put(s, bm, m, bev=0, seg=2, smooth=True, M=None):
        if M is not None: bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
        if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .6], offset=bev, segments=seg, profile=.5, affect='EDGES')
        bmesh.ops.transform(bm, matrix=C.to_4x4(), verts=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(s.n); bm.to_mesh(me); bm.free(); me.materials.append(mat(m)); o = bpy.data.objects.new(s.n, me); bpy.context.scene.collection.objects.link(o)
        for p in me.polygons: p.use_smooth = smooth
        s.o.append(o); return s
    def box(s, c, size, m, bev=.02, seg=2, rot=None):
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); M = Matrix.Translation(c) @ (rot.to_4x4() if rot else Matrix()) @ Matrix.Diagonal((*size, 1)); return s.put(b, m, bev, seg, M=M)
    def lathe(s, prof, m, n=40, M=None):  # prof: [(반지름, 높이)] 축은 y
        b = bmesh.new(); rings = [[b.verts.new((r * math.cos(a), y, r * math.sin(a))) for a in (2 * pi * i / n for i in range(n))] if r > 1e-5 else [b.verts.new((0, y, 0))] for r, y in prof]
        for A, B in zip(rings, rings[1:]):
            for i in range(n):
                j = (i + 1) % n; f = [A[i % len(A)], A[j % len(A)], B[j % len(B)], B[i % len(B)]]; f = list(dict.fromkeys(f))
                if len(f) > 2: b.faces.new(f)
        return s.put(b, m, M=M)
    def tube(s, a, b_, r, m, n=14):
        a, b_ = Vector(a), Vector(b_); d = b_ - a; q = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); l = d.length; e = min(r * .3, .02)
        return s.lathe([(0, 0), (r - e, 0), (r, e), (r, l - e), (r - e, l), (0, l)], m, n, Matrix.Translation(a) @ q)
    def rod(s, a, b_, r, m, n=6):  # 멀리서 보는 가는 봉. 끝을 막지 않는다
        a, b_ = Vector(a), Vector(b_); d = b_ - a
        return s.lathe([(r, 0), (r, d.length)], m, n, Matrix.Translation(a) @ Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4())
    def ball(s, c, r, m, sc=(1, 1, 1), sub=3):
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=r); return s.put(b, m, M=Matrix.Translation(c) @ Matrix.Diagonal((*sc, 1)))
    def torus(s, R, r, m, M=None, n=40, k=12):
        return s.lathe([(R + r * math.cos(a), r * math.sin(a)) for a in (2 * pi * i / k for i in range(k + 1))], m, n, M)
    def truss(s, a, b_, w, m, r=.035):  # 네 줄 사다리꼴 철골
        a, b_ = Vector(a), Vector(b_); d = (b_ - a); L = d.length; d.normalize(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u); k = [u * i * w / 2 + v * j * w / 2 for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for o in k: s.rod(a + o, b_ + o, r, m, 7)
        n = max(1, round(L / w / 1.1))
        for i in range(n):
            for q in range(4): s.rod(a + d * L * i / n + k[q], a + d * L * (i + 1) / n + k[(q + 1) % 4], r * .55, m, 4)
        return s
    def done(s):
        bpy.ops.object.select_all(action='DESELECT')
        for o in s.o: o.select_set(True)
        bpy.context.view_layer.objects.active = s.o[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = s.n
        # 1m 에 무늬 한 칸. 면이 향한 쪽에서 비춘다
        uv = o.data.uv_layers.active or o.data.uv_layers.new(name='UVMap')
        for p in o.data.polygons:
            n = p.normal; ax = max(range(3), key=lambda i: abs(n[i]))
            for li in p.loop_indices: co = o.data.vertices[o.data.loops[li].vertex_index].co; uv.data[li].uv = (co.y, co.z) if ax == 0 else (co.x, co.z) if ax == 1 else (co.x, co.y)
        print(s.n, len(o.data.polygons)); return o
RX = lambda a: Matrix.Rotation(a, 4, 'X'); RY = lambda a: Matrix.Rotation(a, 4, 'Y'); RZ = lambda a: Matrix.Rotation(a, 4, 'Z'); T = Matrix.Translation

# 거대 타이어. 축은 y. 덩어리 무늬를 어긋나게 두른다
p = P('tire'); W = 1.6
p.lathe([(.62, -W + .12), (.8, -W), (1.1, -W + .02), (1.2, -W + .14), (1.235, -W + .4), (1.24, 0), (1.235, W - .4), (1.2, W - .14), (1.1, W - .02), (.8, W), (.62, W - .12)], 'rubber.black', 72)
for i in range(26):
    a = 2 * pi * i / 26
    for j, (y, h, tw) in enumerate([(-1.33, .5, .16), (-.68, .62, -.22), (0, .6, .22), (.68, .62, -.22), (1.33, .5, .16)]):
        t = a + (pi / 26 if j % 2 else 0); p.box((0, 0, 0), (.1, h, .215), 'rubber.black', .018, 1); o = p.o[-1]; M = RY(t) @ T((1.272, y, 0)) @ RX(tw); o.data.transform(C.to_4x4() @ M @ C.to_4x4().inverted())
for sgn in (-1, 1):
    p.lathe([(0, 0), (.3, 0), (.34, .05), (.36, -.06), (.55, -.1), (.6, .02), (.64, .03), (.66, -.02)], 'paint.accent', 48, T((0, sgn * (W - .1), 0)) @ (Matrix() if sgn > 0 else RX(pi)))
    for i in range(8): a = i * pi / 4; p.lathe([(0, .05), (.035, .05), (.035, -.02)], 'metal.steel', 6, T((.45 * math.cos(a), sgn * (W - .1) - sgn * .08, .45 * math.sin(a))) @ (Matrix() if sgn > 0 else RX(pi)))
    p.torus(.98, .02, 'rubber.black', T((0, sgn * (W - .005), 0)), 60, 6)
p.done()

# 큰 망치. 축은 위, 머리는 x 방향으로 눕는다
p = P('hammer'); p.tube((0, .25, 0), (0, -4.75, 0), .085, 'metal.dark', 20); p.lathe([(.2, .3), (.24, .25), (.24, -.25), (.2, -.3)], 'metal.steel', 24, RX(pi / 2))
H = T((0, -5.35, 0)) @ RZ(pi / 2)
p.lathe([(0, -1.46), (.3, -1.46), (.5, -1.42), (.62, -1.3), (.66, -1.1)], 'vinyl.white', 48, H); p.lathe([(.66, -1.1), (.73, -1.08), (.75, -1), (.75, -.86), (.72, -.82)], 'metal.steel', 48, H)
p.lathe([(.72, -.82), (.745, -.6), (.75, -.28)], 'vinyl.accent', 48, H); p.lathe([(.75, -.28), (.755, 0), (.75, .28)], 'vinyl.white', 48, H); p.lathe([(.75, .28), (.745, .6), (.72, .82)], 'vinyl.accent', 48, H)
p.lathe([(.72, .82), (.75, .86), (.75, 1), (.73, 1.08), (.66, 1.1)], 'metal.steel', 48, H); p.lathe([(.66, 1.1), (.62, 1.3), (.5, 1.42), (.3, 1.46), (0, 1.46)], 'vinyl.white', 48, H)
p.lathe([(.16, -4.9), (.2, -4.72), (.2, -4.5), (.13, -4.4), (.09, -4.4)], 'metal.steel', 24)
for y in (-1.5, -3): p.torus(.095, .02, 'metal.steel', T((0, y, 0)), 20, 8)
p.done()

p = P('frame')  # 망치 틀
for x in (-6.4, 6.4):
    for z in (-1.3, 1.3): p.truss((x, -2.5, z), (x * .97, 7.5, z * .25), .32, 'paint.navy')
    p.box((x, .1, 0), (.9, .3, 3.4), 'concrete.light', .05)
p.truss((-6.5, 7.75, 0), (6.5, 7.75, 0), .5, 'paint.navy', .045); p.box((0, 7.6, 0), (.5, .5, .5), 'metal.dark', .04); p.done()

for name, y, w in (('gantry', 6.9, 2.6), ('gantry_rope', 8.4, 2.9)):
    p = P(name)
    for x in (-w, w):
        p.truss((x, -2.5, 0), (x, y + .1, 0), .34, 'paint.navy'); p.box((x, .12, 0), (.9, .3, .9), 'concrete.light', .05)
        p.box((x, 1.6, 0), (.44, 1.1, .44), 'vinyl.accent', .06, 3)
    p.truss((-w - .3, y + .27, 0), (w + .3, y + .27, 0), .36, 'paint.navy'); p.done()
p = P('trapeze'); p.tube((-.86, 0, 0), (.86, 0, 0), .034, 'metal.steel', 18)
for x in (-.8, .8): p.tube((x, -.03, 0), (x, 3.12, 0), .024, 'paint.accent', 12); p.ball((x, 0, 0), .055, 'metal.dark', sub=2); p.lathe([(.05, -.07), (.075, -.05), (.075, .05), (.05, .07)], 'metal.steel', 18, T((x, 3.1, 0)) @ RZ(pi / 2))
p.tube((-.48, 0, 0), (.48, 0, 0), .041, 'leather.dark', 18); p.done()

p = P('knot'); p.lathe([(0, -.33), (.05, -.33), (.075, -.29), (.1, -.24), (.1, -.17), (.06, -.12), (.032, -.1), (.032, .33)], 'rope.tan', 18); p.done()
p = P('rope'); p.lathe([(.032, -.34), (.034, 0), (.032, .34)], 'rope.tan', 14); p.done()

# 톱니 회전판
p = P('gear'); R, N = 3.5, 22; b = bmesh.new(); ring = []
for i in range(N):
    for da, r in ((-.32, R - .28), (-.2, R), (.2, R), (.32, R - .28)): a = 2 * pi * (i + da) / N; ring.append((r * math.cos(a), r * math.sin(a)))
top = [b.verts.new((x, .3, z)) for x, z in ring]; bot = [b.verts.new((x, -.3, z)) for x, z in ring]; b.faces.new(top); b.faces.new(bot[::-1])
for i in range(len(ring)): j = (i + 1) % len(ring); b.faces.new((top[i], bot[i], bot[j], top[j]))
p.put(b, 'paint.accent', .03, 2, smooth=False)
p.lathe([(3.05, .3), (3.05, .318), (2.2, .318), (2.2, .3)], 'track.navy', 72); p.lathe([(2, .3), (2, .318), (.55, .318), (.55, .3)], 'track.white', 72); p.lathe([(.5, .3), (.5, .4), (.42, .44), (0, .44)], 'metal.dark', 40)
for i in range(12): a = i * pi / 6; p.lathe([(0, .35), (.045, .35), (.05, .3)], 'metal.steel', 6, T((3.2 * math.cos(a), 0, 3.2 * math.sin(a))))
p.lathe([(.9, -.3), (.7, -3.5)], 'concrete.light', 32); p.done()
p = P('sweeper'); p.lathe([(0, .42), (.2, .42), (.3, .34), (.32, .2), (.32, -.38)], 'metal.dark', 36)
for i in range(-6, 7):
    x = i * .47
    if abs(x) > .2: p.lathe([(.12, -.235), (.165, -.2), (.17, 0), (.165, .2), (.12, .235)], 'vinyl.accent' if i % 2 else 'vinyl.white', 24, T((x, 0, 0)) @ RZ(pi / 2))
for x in (-3.08, 3.08): p.ball((x, 0, 0), .165, 'vinyl.white')
p.done()

# 권투 장갑. -x 쪽으로 친다
p = P('glove'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=4, radius=.52)
for v in b.verts:
    x, y, z = v.co; v.co.y *= .92 + .06 * (x < 0); v.co.z *= 1.02
    if x > .1: k = (x - .1) / .42; v.co.y *= 1 - .3 * k; v.co.z *= 1 - .3 * k
    v.co.x -= .05 * math.exp(-((y + .02) / .1) ** 2) * (-1 if x < 0 else 0)
p.put(b, 'leather.red'); p.ball((-.06, .1, -.4), .23, 'leather.red', (1.35, .85, .75)); p.lathe([(.34, .3), (.4, .36), (.4, .62), (.35, .68), (.2, .68)], 'leather.white', 36, RZ(-pi / 2)); p.torus(.4, .018, 'leather.red', T((.5, 0, 0)) @ RZ(pi / 2), 36, 8)
n = 7
for i in range(n):
    x0, x1 = .66 + i * .36, .66 + (i + 1) * .36
    for s_ in (-1, 1): p.rod((x0, -.2 * s_, .05 * s_), (x1, .2 * s_, .05 * s_), .028, 'metal.steel', 8)
    p.tube((x0, .2, -.08), (x0, .2, .08), .035, 'metal.dark', 8); p.tube((x0, -.2, -.08), (x0, -.2, .08), .035, 'metal.dark', 8)
p.done()
p = P('wall'); p.box((.05, 0, 0), (.4, 4, 9), 'plywood.wood', .03); p.box((-.17, 1.9, 0), (.1, .24, 9.05), 'paint.navy', .02); p.box((-.17, -1.9, 0), (.1, .24, 9.05), 'paint.navy', .02)
for z in (-4.45, -1.2, 1.2, 4.45): p.box((-.17, 0, z), (.1, 4, .18), 'paint.navy', .02)
for z in (-2.4, 0, 2.4): p.torus(.62, .07, 'paint.accent', T((-.17, 0, z)) @ RZ(pi / 2), 48, 10); p.lathe([(0, 0), (.6, 0)], 'rubber.black', 40, T((-.165, 0, z)) @ RZ(pi / 2))
for z in (-3.6, 3.6): p.truss((.7, -4.5, z), (.7, 1.7, z), .3, 'paint.navy')
p.done()

p = P('tramp'); w, d = 1.4, 1.75
for a, b_ in (((-w, 0, -d), (w, 0, -d)), ((-w, 0, d), (w, 0, d)), ((-w, 0, -d), (-w, 0, d)), ((w, 0, -d), (w, 0, d))): p.tube(a, b_, .07, 'metal.steel', 14)
p.box((0, .12, 0), (2 * w - .7, .03, 2 * d - .7), 'fabric.black', .01, 1); p.box((0, .137, 0), (.5, .008, .09), 'vinyl.white', 0); p.box((0, .137, 0), (.09, .008, .5), 'vinyl.white', 0)
for sx, sz, X, Z in ((1, 0, .36, 2 * d + .1), (-1, 0, .36, 2 * d + .1), (0, 1, 2 * w + .1, .36), (0, -1, 2 * w + .1, .36)): p.box((sx * (w - .16), .13, sz * (d - .16)), (X, .07, Z), 'vinyl.accent', .03, 3)
for x in (-w, w):
    for z in (-d, d): p.tube((x, 0, z), (x, -3, z), .07, 'metal.steel', 14)
p.done()

p = P('belltower')
for x in (-1.7, 1.7): p.truss((x, 0, 0), (x, 5.1, 0), .32, 'paint.navy'); p.box((x, .15, 0), (.8, .3, .8), 'concrete.light', .04); p.box((x, 1.3, 0), (.42, 1.2, .42), 'vinyl.accent', .06, 3)
p.truss((-2, 5.25, 0), (2, 5.25, 0), .34, 'paint.navy'); p.done()
p = P('bell'); p.lathe([(0, .62), (.1, .62), (.16, .56), (.3, .46), (.36, .3), (.4, .05), (.46, -.18), (.58, -.36), (.62, -.42), (.6, -.45), (.54, -.4), (.42, -.2), (.36, .05), (.3, .28), (0, .4)], 'metal.gold', 56)
p.torus(.41, .015, 'metal.gold', T((0, .02, 0)), 56, 8); p.torus(.545, .014, 'metal.gold', T((0, -.31, 0)), 56, 8); p.torus(.11, .035, 'metal.dark', T((0, .72, 0)) @ RX(pi / 2), 24, 10)
p.tube((0, .3, 0), (0, -1.9, 0), .026, 'rope.tan', 12); p.ball((0, -.42, 0), .1, 'metal.dark', sub=2); p.lathe([(0, -2.02), (.06, -2.01), (.075, -1.95), (.06, -1.88), (.026, -1.85)], 'vinyl.accent', 18)
for i in range(5): p.torus(.034, .012, 'vinyl.accent', T((0, -.95 - i * .2, 0)), 14, 6)
p.done()

# 뜬 발판. 공기를 넣은 비닐
p = P('pad'); p.box((0, 0, 0), (2.5, .5, 2.5), 'vinyl.white', .13, 6)
for z in (-.8, 0, .8): p.box((0, .235, z), (2.1, .05, .6), 'vinyl.accent', .022, 3)
for x in (-1.24, 1.24): p.torus(.13, .025, 'rubber.black', T((x, .02, 0)) @ RZ(pi / 2), 20, 8)
p.done()

# 출발 아치
FR = lambda d: Matrix.Rotation(-math.atan2(d.x, d.y), 3, 'Z')
p = P('arch'); r = .42; n = 26; pts = [Vector((3.15, 0, 0)), Vector((3.15, 1.6, 0))] + [Vector((3.15 * math.cos(t), 1.6 + 2.4 * math.sin(t), 0)) for t in (pi * i / n for i in range(1, n))] + [Vector((-3.15, 1.6, 0)), Vector((-3.15, 0, 0))]
for i, (a, b_) in enumerate(zip(pts, pts[1:])):
    b = bmesh.new(); d = (b_ - a).normalized(); q0 = FR((d + (a - pts[i - 1]).normalized()) if i else d); q1 = FR((d + (pts[i + 2] - b_).normalized()) if i + 2 < len(pts) else d); K = 24; A = [b.verts.new(a + q0 @ Vector((r * math.cos(t), 0, r * math.sin(t)))) for t in (2 * pi * k / K for k in range(K))]; m_ = [b.verts.new((a + b_) / 2 + q0 @ Vector((r * 1.05 * math.cos(t), 0, r * 1.05 * math.sin(t)))) for t in (2 * pi * k / K for k in range(K))]; B = [b.verts.new(b_ + q1 @ Vector((r * math.cos(t), 0, r * math.sin(t)))) for t in (2 * pi * k / K for k in range(K))]
    for U, L in ((A, m_), (m_, B)):
        for k in range(K): b.faces.new((U[k], U[(k + 1) % K], L[(k + 1) % K], L[k]))
    p.put(b, 'vinyl.accent' if i in (0, 1, 2, 3, n - 2, n - 1, n, n + 1) else 'vinyl.white')
p.done()

# 뜀틀
p = P('boxlayer'); w, h, d = 1.5, .26, .62; t = .045
for z in (-d / 2 + t / 2, d / 2 - t / 2): p.box((0, 0, z), (w, h - .012, t), 'plywood.wood', .012)
for x in (-w / 2 + t / 2, w / 2 - t / 2): p.box((x, 0, 0), (t, h - .012, d - .02), 'plywood.wood', .012)
for z in (-d / 2 - .002, d / 2 + .002): p.box((0, 0, z), (.3, .05, .012), 'rubber.black', .02, 3)
p.box((0, 0, 0), (w - .06, .02, d - .06), 'plywood.wood', 0); p.done()
p = P('boxtop'); p.box((0, -.09, 0), (1.5, .15, .62), 'plywood.wood', .012); p.box((0, .06, 0), (1.52, .22, .66), 'leather.tan', .09, 5); p.torus(.0, .001, 'leather.tan', n=6, k=4); p.done()
p = P('spring'); q = Matrix.Rotation(-.1, 3, 'X'); p.box((0, .02, 0), (1.3, .05, 1.12), 'plywood.wood', .015, 2, q); p.box((0, .05, 0), (1.2, .02, 1.02), 'track.navy', .006, 1, q); p.box((0, -.07, 0), (1.3, .04, 1.1), 'plywood.wood', .012)
for x in (-.45, 0, .45): p.lathe([(.06, -.06), (.06, .05)], 'metal.steel', 14, T((x, 0, .35)))
p.done()
p = P('mat'); p.box((0, 0, 0), (4, .24, 6), 'vinyl.navy', .06, 4)
for z in (-1, 1): p.box((0, .118, z), (3.9, .012, .05), 'vinyl.white', 0)
p.done()

# 관중석 한 칸 (길이 12m, z 방향). x 가 커질수록 높아진다
p = P('stand')
for i in range(7): p.box((i * .85 + .42, .9 + i * .24, 0), (.87, 1.8 + i * .48 - .0, 12), 'concrete.light', .01, 1); p.box((i * .85 + .5, 1.98 + i * .48, 0), (.4, .06, 11.8), 'vinyl.navy', .02)
p.box((-.25, 2.1, 0), (.06, .9, 12), 'vinyl.white', .01, 1); p.box((-.29, 2.1, 0), (.02, .5, 12), 'vinyl.accent', 0)
for z in (-5.7, 0, 5.7): p.truss((6.3, 0, z), (6.3, 9, z), .42, 'paint.navy', .045); p.truss((6.3, 8.9, z), (.3, 9.7, z), .36, 'paint.navy', .04)
p.box((3.2, 9.55, 0), (7.4, .06, 12.2), 'vinyl.white', .02, 1, Matrix.Rotation(-.13, 3, 'Z')); p.done()

# 한강 다리 한 경간 (길이 60m, x 방향)
p = P('bridge'); p.box((0, 14, 0), (60, 1.1, 13), 'concrete.light', .1, 1); p.box((0, 13, 0), (60, 1.2, 9), 'paint.navy', .1, 1)
for z in (-6.3, 6.3):
    p.box((0, 15, z), (60, .9, .2), 'concrete.light', .04, 1); n = 24
    A = [Vector((-30 + 60 * i / n, 14 + 11 * math.sin(pi * i / n), z * .93)) for i in range(n + 1)]
    for a, b_ in zip(A, A[1:]): p.rod(a, b_, .55, 'paint.accent', 8)
    for a in A[1:-1:2]: p.rod(a, (a.x, 14.5, a.z), .11, 'metal.steel', 4)
for i in range(4, 21, 4): x = -30 + 60 * i / 24; y = 14 + 11 * math.sin(pi * i / 24); p.tube((x, y, -5.9), (x, y, 5.9), .32, 'paint.accent', 8)
p.box((-30, 6.5, 0), (3.2, 14, 10), 'concrete.light', .4, 2); p.box((-30, -.5, 0), (5, 2, 13), 'concrete.light', .4, 2); p.done()

out = ROOT / 'public/models/props.glb'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / 'blender/props.blend'))
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_apply=True, export_animations=False)
print('EXPORTED', out.stat().st_size)
