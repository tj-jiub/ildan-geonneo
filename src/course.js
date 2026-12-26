// 장애물 배치. 숫자는 모두 미터. 앞이 +z, 물 높이가 0이다. 균형은 여기서 고친다.
import { M } from './body.js';
const { V, Q, qx, qy, qz, cl } = M;
const deck = (S, z0, z1, w = 6, y = 1, o = {}) => { const l = (z1 - z0) / 2; return S.add('deck', 'fixed', [o.x || 0, y - .3, z0 + l], { size: [w, .6, l * 2], cols: [{ s: ['box', w / 2, .3, l], fr: .9, tag: o.tag }], ...o }) };
const box4 = (x, y, z) => [[x, y, z], [-x, y, z], [x, y, -z], [-x, y, -z]];
// 다시 시작할 자리. w 는 그 단의 반폭(여기로 기어오른다), s 는 오르는 쪽을 정할 때만
const ck = (S, z, w = 3, s = 0) => S.checks.push(Object.assign(V(0, 1, z), { w, s }));
// 구간. 화면의 이름표, 도움말, 자동 선수가 함께 쓴다. z0 부터 다음 구간 전까지
const seg = (S, kind, z0, d = {}) => S.segs.push({ kind, z0, ...d });
export const NAME = { pad: '뜬 발판', tire: '거대 타이어', trap: '그네 봉', ham: '큰 망치', rope: '밧줄', gear: '톱니 회전판', glove: '권투 장갑', tramp: '하늘 뛰기', floe: '유빙', log: '통나무', ball: '눈덩이', belt: '컨베이어', ship: '매달린 컨테이너', jet: '물대포', zip: '집라인' };
// 맵. medal 은 [금, 은] 초
export const MAPS = { han: { name: '한강', sub: '낮, 장애물 8개', medal: [50, 80], build: han }, ice: { name: '겨울 호수', sub: '눈, 미끄러운 얼음', medal: [55, 90], build: ice }, port: { name: '야간 항구', sub: '밤, 움직이는 바닥', medal: [42, 75], build: port } };

// ---------- 장애물
function start(S, z1 = 5.4) { deck(S, -9, z1); S.add('arch', 'fixed', [0, 1, z1 - 2.9]); ck(S, -2) }
// 물에 뜬 발판. 밟은 쪽이 기운다
function pads(S, L, edge, kind = 'pad', r = 1.4, tag) { seg(S, kind, edge - 9, { edge }); L.forEach(([z, x], i) => S.add(kind, 'dynamic', [x, .2, z], { size: [r * 2, .5, r * 2], seed: i, ad: 1.8, ld: .3, cols: [{ s: ['box', r, .25, r], m: 215 * r * r, fr: .95, tag }], float: { pts: box4(r * .82, 0, r * .82), k: 2.7, tie: [x, z] } })) }
// 거대 타이어. 밟고 뛰면 뒤로 돈다
function tires(S, zs, edge) { const { R, world: W } = S; seg(S, 'tire', edge - 4.4, { edge, zs }); zs.forEach((z, i) => { const ax = S.add('axle', 'kin', [0, .4, z], { kin: t => [{ x: 0, y: .4 + Math.sin(t * 1.1 + i * 1.7) * .13, z }] }); const t = S.add('tire', 'dynamic', [0, .4, z], { rot: qz(Math.PI / 2), ad: .9, cols: [{ s: ['cyl', 1.6, 1.32], m: 520, fr: 1.1 }] }); W.createImpulseJoint(R.JointData.revoluteWithAxes({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), ax.body, t.body, true) }) }
// 그네 봉
function traps(S, zs, edge, y = 6.9, L = 3.1) { const { R, world: W } = S; seg(S, 'trap', edge - 5, { edge, zs }); zs.forEach((z, i) => { const f = S.add('gantry', 'fixed', [0, 0, z], { size: [0, y, 0] }); const b = S.add('trapeze', 'dynamic', [0, y - L, z], { size: [1.5, L, 0], ad: .12, cols: [{ s: ['cap', .75, .035], q: qz(Math.PI / 2), m: 14, ghost: 1 }] }); W.createImpulseJoint(R.JointData.revolute({ x: 0, y, z: 0 }, { x: 0, y: L, z: 0 }, { x: 1, y: 0, z: 0 }), f.body, b.body, true); S.grab('t' + (i + 1), b.body, [-.75, 0, 0], [.75, 0, 0]) }) }
// 큰 망치. 좁은 다리를 가로질러 흔들린다
function hammers(S, L, z0, z1, tag) { seg(S, 'ham', z0 - 4.2, { L }); deck(S, z0, z1, 1.7, 1, { tag }); L.forEach(([z, ph]) => { S.add('frame', 'fixed', [0, 0, z], { size: [0, 7.6, 0] }); S.add('hammer', 'kin', [0, 7.6, z], { size: [.85, 5.5, 0], kin: t => [null, qz(Math.sin(t * 1.75 + ph) * 1.12)], cols: [{ s: ['cap', .75, .72], q: qz(Math.PI / 2), p: [0, -5.35, 0], re: .3 }, { s: ['cap', 2.1, .07], p: [0, -2.4, 0] }] }) }) }
// 밧줄. 여러 마디가 이어져 휘어진다
function rope(S, z, edge) { const { R, world: W } = S; seg(S, 'rope', edge - 3.2, { edge, z }); const y = 8.4, n = 9, l = .66; let prev = S.add('gantry', 'fixed', [0, 0, z], { size: [0, y, 0], rope: 1 }).body, at = { x: 0, y, z: 0 }; for (let i = 0; i < n; i++) { const last = i == n - 1, b = S.add(last ? 'knot' : 'rope', 'dynamic', [0, y - l * (i + .5), z], { size: [0, l, 0], ad: .5, ld: .02, cols: [{ s: ['cap', l / 2 - .03, .035], m: last ? 6 : 3.4, ghost: 1 }] }); b.body.setAdditionalMassProperties(0, V(), { x: .25, y: .1, z: .25 }, Q(), true); W.createImpulseJoint(R.JointData.spherical(at, { x: 0, y: l / 2, z: 0 }), prev, b.body, true); if (i > 3) S.grab('rope', b.body, [0, -l / 2, 0], [0, l / 2, 0], 'rope'); prev = b.body; at = { x: 0, y: -l / 2, z: 0 } } }
// 톱니 회전판. 바닥은 천천히, 막대는 반대로 돈다
function gear(S, z) { seg(S, 'gear', z - 7.9, { z }); S.add('gear', 'kin', [0, .7, z], { size: [3.5, .6, 0], kin: t => [null, qy(t * .55)], cols: [{ s: ['cyl', .3, 3.5], fr: 1 }] }); S.add('sweeper', 'kin', [0, 1.42, z], { size: [3.2, 0, 0], kin: t => [null, qy(-t * 1.25)], cols: [{ s: ['cap', 3, .17], q: qz(Math.PI / 2), re: .2 }, { s: ['cyl', .35, .32], p: [0, -.05, 0] }] }) }
// 권투 장갑. 옆 벽에서 튀어나온다
function gloves(S, zs, z0) { seg(S, 'glove', z0, { zs }); S.add('wall', 'fixed', [3.1, 2, zs[1]], { size: [.5, 4, 9], cols: [{ s: ['box', .25, 2, 4.5] }] });
  zs.forEach((z, i) => S.add('glove', 'kin', [2.6, 2, z], { size: [.55, 0, 0], kin: t => { const u = ((t + i * .75) % 2.5) / 2.5, k = u < .1 ? 0 : u < .16 ? (u - .1) / .06 : u < .34 ? 1 : u < .75 ? 1 - (u - .34) / .41 : 0; return [{ x: 2.6 - k * 2.9, y: 2, z }] }, cols: [{ s: ['ball', .52], re: .4 }, { s: ['cap', 1.3, .1], q: qz(Math.PI / 2), p: [1.8, 0, 0], ghost: 1 }] })) }
// 트램펄린에서 높은 단으로, 종 치기
function finale(S, z = 98.95) { const { R, world: W } = S, zb = z + 8.05; seg(S, 'tramp', z - 1.95, { zb }); S.add('tramp', 'fixed', [0, .85, z], { size: [2.8, .3, 3.5], cols: [{ s: ['box', 1.4, .15, 1.75], tag: { bounce: 11.9 } }] });
  deck(S, z + 3.25, z + 11.55, 6, 4.1, { tall: 1 }); const f = S.add('belltower', 'fixed', [0, 4.1, zb]); const b = S.add('bell', 'dynamic', [0, 8.3, zb], { ad: .5, cols: [{ s: ['cap', .5, .05], p: [0, -1.3, 0], m: 9, ghost: 1 }] }); W.createImpulseJoint(R.JointData.revolute({ x: 0, y: 5, z: 0 }, { x: 0, y: .8, z: 0 }, { x: 1, y: 0, z: 0 }), f.body, b.body, true); S.grab('bell', b.body, [0, -1.9, 0], [0, -.8, 0], 'rope');
  S.end = zb; S.rule = () => { if (!S.done && S.p.on?.g.id == 'bell' && S.p.on.js.length == 2) { S.done = true; S.ev('finish', S.time) } } }
// 통나무. 좌우로 구르며 발밑을 흘려보낸다
function log(S, z0, z1) { const l = (z1 - z0) / 2, r = .95; seg(S, 'log', z0 - 4.6, { edge: z0 - .4, z1 }); S.add('log', 'kin', [0, .05, z0 + l], { size: [r, l * 2, 0], kin: t => [null, qz(Math.sin(t * .95) * 1.5).multiply(qx(Math.PI / 2))], rot: qx(Math.PI / 2), cols: [{ s: ['cyl', l, r], fr: 1 }] }) }
// 눈덩이. 줄마다 옆에서 굴러와 반대쪽 물에 빠진다
function balls(S, zs, z0, z1, w = 7, tag) { seg(S, 'ball', z0 - 3.8, { zs, w }); deck(S, z0, z1, w, 1, { tag }); const R0 = .85, T = 3.3, v = 5.2, h = w / 2;
  zs.forEach((z, i) => { const d = i % 2 ? 1 : -1; S.add('chute', 'fixed', [-d * (h + 2.2), 1, z], { size: [3.6, 0, d] }); S.add('ball', 'kin', [0, -4, z], { size: [R0, 0, 0], lane: i, kin: t => { const u = ((t + i * .95) % T), x = -h - 3.8 + u * v, over = x - h; let y = 1 + R0 + cl((-h - .4 - x) / 3) * .75; if (over > 0) y -= over * over * .32; if (y < -2.6) y = -4; return [{ x: x * d, y, z }, qz(-u * v / R0 * d)] }, cols: [{ s: ['ball', R0], re: .35 }] }) }) }
// 컨베이어. 바닥이 뒤로 흐르고, 하늘에서 떨어진 상자가 실려 온다
function belt(S, z0, z1, edge) { const l = (z1 - z0) / 2, v = 2.9, T = 2.1, n = 3; seg(S, 'belt', edge - 9, { edge, z1 }); S.add('belt', 'fixed', [0, .7, z0 + l], { size: [3.4, .6, l * 2], v, cols: [{ s: ['box', 1.7, .3, l], tag: { belt: -v } }] });
  for (let i = 0; i < n; i++) S.add('crate', 'kin', [0, -4, z1], { size: [1.05, .8, 1.05], kin: t => { const q = (t + i * T) / (T * n), k = Math.floor(q), u = (q - k) * T * n, x = ((k * 3 + i) % 2 ? .85 : -.85), f = .55; let z = z1 - .9, y = 1.4; if (u < f) y = 1.4 + 6 * (1 - (u / f) ** 2); else z -= (u - f) * v; if (z < z0 - .3) { y -= (z0 - .3 - z) ** 2 * 2.2; if (y < -2) y = -4 } return [{ x, y, z }] }, cols: [{ s: ['box', .525, .4, .525], fr: .6 }] }) }
// 크레인에 매달린 컨테이너. 좌우로 흔들린다
function ships(S, L, edge) { seg(S, 'ship', edge - 4.4, { edge, L }); L.forEach(([z, a, w, ph], i) => S.add('ship', 'kin', [0, -.2, z], { size: [3, 2.4, 5], seed: i, kin: t => [{ x: Math.sin(t * w + ph) * a, y: -.2 + Math.sin(t * 1.3 + ph) * .05, z }, qz(-Math.cos(t * w + ph) * a * .018)], cols: [{ s: ['box', 1.5, 1.2, 2.5], fr: 1 }] })) }
// 물대포. 켜진 동안 옆으로 민다
export const jetOn = (t, i) => (t + i * .8) % 2.4 < 1.25;
function jets(S, zs, z0, z1) { seg(S, 'jet', z0 - 3.8, { zs }); deck(S, z0, z1, 2.1); zs.forEach((z, i) => { const d = i % 2 ? 1 : -1; S.add('jet', 'fixed', [-d * 5.2, 1.4, z], { size: [d, i, 0] }); S.push.push(p => { const c = p.com; if (!jetOn(S.t, i) || Math.abs(c.z - z) > .85 || Math.abs(c.x) > 4 || c.y < .5 || c.y > 3.6 || !['stand', 'air', 'limp'].includes(p.st)) return; S.jetHit = S.t; p.field(V(d * (p.st == 'stand' ? 21 : 9), 0, 0)) }) }) }
// 집라인. 손잡이를 잡으면 줄을 타고 미끄러져 내려간다
function zip(S, z0, z1, edge) { seg(S, 'zip', edge - 4, { edge, z1 }); const y0 = 3.85, y1 = 3.3, L = z1 - z0, st = { s: 0, v: 0, w: 0 }; S.add('zipline', 'fixed', [0, 0, z0], { size: [y0, y1, L] }); const h = S.add('zipbar', 'kin', [0, y0, z0], { size: [1.1, 0, 0], kin: () => [{ x: 0, y: y0 + (y1 - y0) * st.s / L, z: z0 + st.s }], cols: [{ s: ['cap', .55, .035], q: qz(Math.PI / 2), ghost: 1 }] }); S.grab('zip', h.body, [-.5, 0, 0], [.5, 0, 0]);
  S.push.push(p => { const on = p.on?.g.id == 'zip' && p.on.js.length == 2, dt = 1 / 120; if (on) { st.v = Math.min(9.5, st.v + 7.5 * dt); st.w = .8; if (st.s > L - 2.4) st.v = Math.max(1.5, st.v - 26 * dt); st.s = Math.min(L, st.s + st.v * dt) } else { st.v = 0; if ((st.w -= dt) < 0) st.s = Math.max(0, st.s - 11 * dt) } S.zipV = on ? st.v : 0 }) }

// ---------- 맵
function han(S) { start(S); pads(S, [[8.4, 0], [12.6, .9], [16.8, -.6]], 5.4); deck(S, 19.2, 23); ck(S, 20.6); tires(S, [25, 28.2, 31.4], 23); deck(S, 33.3, 38); ck(S, 34.6); traps(S, [40.1, 45.6], 38); deck(S, 49.2, 53.4); ck(S, 50.8); hammers(S, [[56.4, 0], [61, 1.4]], 53.4, 64.4); deck(S, 64.4, 67.6); ck(S, 65.8); rope(S, 70.4, 67.6); deck(S, 74.6, 78.6); ck(S, 76.2); gear(S, 82.5); deck(S, 86.4, 97, 2.6); ck(S, 87.4, 1.3, -1); gloves(S, [89.6, 92, 94.4], 86.4); ck(S, 96, 1.3, -1); finale(S) }
function ice(S) { const I = { ice: .34 }; start(S); pads(S, [[8.6, 0], [12.7, 1.3], [16.8, -.4], [20.9, 1]], 5.4, 'floe', 1.55, I); deck(S, 23.6, 27.4); ck(S, 25); log(S, 27.8, 37); deck(S, 37.4, 41); ck(S, 38.8); balls(S, [44.2, 47.6, 51, 54.4], 41, 57, 7, I); deck(S, 57, 61); ck(S, 58.6); traps(S, [63.1], 61); deck(S, 66.7, 70.6); ck(S, 68.2); hammers(S, [[73.6, 0], [78.2, 1.4]], 70.6, 81.6, I); deck(S, 81.6, 84.6); ck(S, 83); rope(S, 87.4, 84.6); deck(S, 91.6, 97); ck(S, 93); finale(S) }
function port(S) { start(S, 2.6); belt(S, 4.4, 19.4, 2.6); deck(S, 20.4, 24); ck(S, 22); ships(S, [[27.9, 1, .7, 0], [34.3, 1.3, .8, 1.6], [40.8, 1.5, .75, 3]], 24); deck(S, 45.4, 48.8); ck(S, 46.8); jets(S, [51.4, 54.4, 57.4], 48.8, 59.4); deck(S, 59.4, 63.4); ck(S, 60.8); zip(S, 65.3, 78.5, 63.4); deck(S, 80.5, 84.6); ck(S, 82); tires(S, [86.6, 89.8], 84.6); deck(S, 91.7, 97); ck(S, 93.2); finale(S) }
export function course(S) { MAPS[S.map].build(S) }

// 뜀틀. 성공할 때마다 한 단 높아진다. 단은 하나씩 따로 움직여서, 걸리면 무너진다
export const LAYER = .26, FIRST = 1.3;
export function vault(S) { S.level = S.level || 1; S.lives = 3; deck(S, -18, 26, 9); ck(S, -13, 4.5); S.box = [];
  const zB = 0; S.add('spring', 'fixed', [0, 1.09, zB - 1.95], { size: [1.3, .18, 1.1], cols: [{ s: ['box', .65, .09, .55], tag: { spring: 1 } }] }); S.add('mat', 'fixed', [0, 1.12, zB + 4.6], { size: [4, .24, 6], cols: [{ s: ['box', 2, .12, 3], re: 0 }] });
  S.build = () => { for (const o of S.box) { S.world.removeRigidBody(o.body); S.objs.splice(S.objs.indexOf(o), 1) } S.box = []; S.top = 1; const n = 4 + S.level; for (let i = 0; i < n; i++) { const h = i == n - 1 ? .34 : LAYER, w = 1.5 - i * .035, y = S.top + h / 2; S.box.push(S.add(i == n - 1 ? 'boxtop' : 'boxlayer', 'dynamic', [0, y, zB], { size: [w, h, .62 - i * .012], ad: .4, cols: [{ s: ['box', w / 2, h / 2 - .002, .31 - i * .006], m: i == n - 1 ? 26 : 17, fr: .9 }] })); S.top += h } S.height = S.top - 1; S.ok = null; S.ev('level', S.level) };
  S.build(); let state = 'run', wait = 0, push = false; S.phase = () => state;
  S.pre = I => { const p = S.p, c = p.com; if (state == 'run') { if (p.st == 'stand' && p.gr?.tag?.spring && p.buf > 0 || (p.st == 'stand' && I.hold && !p.held && p.gr?.tag?.spring)) { // 발구름. 판의 앞쪽 끝에 가까울수록 높이 뜬다
        const k = 1 - Math.min(1, Math.abs(c.z - (zB - 1.6)) / .8), run = Math.min(1, Math.max(0, p.vel.z) / 5.6); S.power = k; p.buf = 0; p.jump(5.7 + k * 2.7 * run, null); p.held = I.hold; state = 'fly'; push = false; S.ev('spring', k) } }
    else if (state == 'fly') { const h = p.hand('l').add(p.hand('r')).multiplyScalar(.5); if (!push && I.hold && c.z > zB - .75 && c.z < zB + .5 && c.y < S.top + 1.2 && c.y > S.top + .05 && p.st == 'air') { push = true; for (const n in p.b) { const b = p.b[n], v = lv(b); b.setLinvel({ x: v.x, y: Math.max(v.y, 4.3), z: Math.max(v.z, 4.6) }, true) } p.free = .4; S.ev('push') } } };
  const lv = M.lv; S.vaultHelp = () => state == 'fly' && !push;
  S.rule = () => { const p = S.p; if (S.done) return; if (state == 'run' && p.com.z > zB - .5 && Math.abs(p.com.x) < 3) state = 'fly'; if (state == 'fly' && (p.com.z > zB + 1 && (p.st == 'stand' || p.st == 'limp') || p.st == 'limp' && p.limp < .1 || p.com.z < zB - 3)) { const top = S.box.at(-1).body.translation(), ok = p.com.z > zB + .9 && Math.abs(top.y - (S.top - .17)) < .12 && Math.abs(p.com.x) < 2.4 && p.st == 'stand'; S.ok = ok; state = 'wait'; wait = ok ? 1.5 : 1.9; if (ok) { S.best = Math.max(S.best || 0, S.height); S.ev('clear', S.height) } else { S.lives--; S.ev('miss', S.lives) } }
    if (state == 'wait' && (wait -= 1 / 120) <= 0) { if (S.ok) S.level++; if (S.lives <= 0) { S.done = true; S.ev('finish', S.best || 0); return } S.build(); S.spawn(); state = 'run' } } }
