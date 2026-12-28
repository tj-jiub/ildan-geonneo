// 관절로 이은 몸. 11조각을 관절로 잇고, 관절 모터가 자세를 만든다. 화면은 모른다(노드에서도 돈다).
import * as THREE from 'three';
export const DT = 1 / 120, G = 15;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = (x = 0, y = 0, z = 0, w = 1) => new THREE.Quaternion(x, y, z, w);
const qx = a => Q().setFromAxisAngle(V(1, 0, 0), a), qy = a => Q().setFromAxisAngle(V(0, 1, 0), a), qz = a => Q().setFromAxisAngle(V(0, 0, 1), a);
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
// MATE: 친구 몸(다른 기기에서 받은 자세대로 옮기는 몸). 내 몸하고만 부딪히고, 장애물이나 발밑 찾기에는 걸리지 않는다
export const ENV = 1, BODY = 2, MATE = 4, grp = (m, f) => (m << 16) | f;
// 이름: [가운데 자리, 무게, 충돌 모양(반길이, 반지름), 길이]. 팔다리는 곧게 내린 상태가 기준이다
const PARTS = {
  pel: [[0, .96, -.01], 13, [.05, .125], .3], chest: [[0, 1.28, -.02], 17, [.1, .155], .42], head: [[0, 1.63, .03], 4.6, [.03, .11], .24],
  ual: [[.181, 1.24, 0], 2.4, [.08, .05], .257], lal: [[.181, .97, 0], 2, [.12, .045], .34], uar: [[-.181, 1.24, 0], 2.4, [.08, .05], .257], lar: [[-.181, .97, 0], 2, [.12, .045], .34],
  thl: [[.105, .695, 0], 6.5, [.14, .075], .44], cal: [[.105, .26, 0], 4, [.15, .06], .41], thr: [[-.105, .695, 0], 6.5, [.14, .075], .44], car: [[-.105, .26, 0], 4, [.15, .06], .41],
};
const JOINTS = [['pel', 'chest', [0, 1.09, -.02], 14], ['chest', 'head', [0, 1.49, .01], 13], ['chest', 'ual', [.181, 1.369, 0], 13], ['chest', 'uar', [-.181, 1.369, 0], 13], ['pel', 'thl', [.105, .915, 0], 17], ['pel', 'thr', [-.105, .915, 0], 17]];
const HINGES = [['ual', 'lal', [.181, 1.112, 0], -2.5, .02, 16], ['uar', 'lar', [-.181, 1.112, 0], -2.5, .02, 16], ['thl', 'cal', [.105, .475, 0], -.02, 2.5, 19], ['thr', 'car', [-.105, .475, 0], -.02, 2.5, 19]];
const HAND = V(0, -.195, 0), LIMB = { ual: 'lal', uar: 'lar', thl: 'cal', thr: 'car' };
export const NAMES = Object.keys(PARTS), SHAPE = NAMES.map(n => PARTS[n][2]);

// 자세. 팔다리는 "어느 쪽을 향하는가"로 적는다. 앞이 +z, 왼쪽이 +x
const base = () => ({ pel: Q(), sp: qx(.04), hd: Q(), ual: V(.2, -1, .02), lal: V(.1, -1, .25), uar: V(-.2, -1, .02), lar: V(-.1, -1, .25), thl: V(.07, -1, .04), cal: V(.03, -1, -.04), thr: V(-.07, -1, .04), car: V(-.03, -1, -.04), curl: .4 });
const two = (p, k, a, b) => { p[k + 'l'] = V(...a); p[k + 'r'] = V(-a[0], a[1], a[2]); const j = k == 'ua' ? 'la' : 'ca'; p[j + 'l'] = V(...b); p[j + 'r'] = V(-b[0], b[1], b[2]); return p };
export const POSE = {
  stand: base,
  crouch: () => { const p = base(); p.sp = qx(.5); two(p, 'th', [.2, -.75, .75], [.05, -.8, -.6]); return two(p, 'ua', [.5, -.7, -.3], [.2, -.7, .5]) },
  jump: () => { const p = base(); p.sp = qx(.02); two(p, 'ua', [.55, .5, .5], [.3, .9, .5]); p.thl = V(.08, -.75, .65); p.cal = V(.03, -.9, -.45); p.thr = V(-.08, -1, -.2); p.car = V(-.03, -.8, -.6); return p },
  fall: () => { const p = base(); two(p, 'ua', [1, .1, .1], [.8, .5, .3]); p.thl = V(.15, -.85, .5); p.cal = V(.05, -1, -.2); p.thr = V(-.15, -.95, .2); p.car = V(-.05, -.9, -.4); p.curl = .1; return p },
  tuck: () => { const p = base(); p.sp = qx(.75); p.hd = qx(.4); two(p, 'th', [.13, .35, 1], [.08, -.75, -.65]); two(p, 'ua', [.35, -.75, .7], [-.1, -.35, .9]); p.curl = .8; return p },
  reach: () => { const p = base(); p.sp = qx(-.05); two(p, 'ua', [.12, 1, .25], [.02, 1, .2]); two(p, 'th', [.08, -1, -.08], [.04, -1, -.3]); p.hd = qx(-.3); p.curl = .1; return p },
};
const swingPose = k => { const p = base(); p.sp = qx(k * .3); two(p, 'ua', [.08, 1, .05], [0, 1, 0]); two(p, 'th', [.06, -1, -.12 + k * .85], [.04, -1, -.2 + k * .55]); p.hd = qx(-.2 + k * .2); p.curl = 1.2; return p };
function runPose(ph, k) { // k: 0 걷기, 1 뛰기
  const s = Math.sin(ph), c = Math.cos(ph), a = lerp(.4, .95, k), p = base();
  const leg = (s, c) => { const th = s * a + .06 + k * .22, kn = Math.max(0, c) * lerp(.75, 1.75, k) + .1 + k * .16; return [V(0, -Math.cos(th), Math.sin(th)), V(0, -Math.cos(th - kn), Math.sin(th - kn))] };
  [p.thl, p.cal] = leg(s, c);[p.thr, p.car] = leg(-s, -c); p.thl.x = .05; p.thr.x = -.05;
  const arm = (s, x) => { const u = s * lerp(.35, .95, k) - .05, e = lerp(.3, 1.6, k); return [V(x * .2, -Math.cos(u), Math.sin(u)), V(-x * .1 * k, -Math.cos(u + e), Math.sin(u + e))] };
  [p.ual, p.lal] = arm(-s, 1);[p.uar, p.lar] = arm(s, -1); p.pel = qx(.05 + k * .16).multiply(qy(s * .14)); p.sp = qx(.04 + k * .08).multiply(qy(-s * .3)); p.curl = .5 + k * .5; return p }

const X = V(1, 0, 0), t1 = V(), t2 = V(), q1 = Q(), rv = b => { const v = b.translation(); return V(v.x, v.y, v.z) }, rq = b => { const q = b.rotation(); return Q(q.x, q.y, q.z, q.w) }, lv = b => { const v = b.linvel(); return V(v.x, v.y, v.z) }, av = b => { const v = b.angvel(); return V(v.x, v.y, v.z) };
export const M = { V, Q, qx, qy, qz, cl, lerp, rv, rq, lv, av };
// 팔다리 두 마디의 방향에서 윗마디의 방향과 꺾인 각도를 구한다. 팔꿈치와 무릎은 한 축으로만 꺾인다
function limb(u, l, side, arm) { u = u.clone().normalize(); l = l.clone().normalize(); const c = u.clone().cross(l), s = c.length(), y = u.clone().negate(); let x = side.clone().addScaledVector(y, -side.dot(y)); if (s > .12) { const h = c.multiplyScalar((arm ? -1 : 1) / s); if (arm || h.dot(side) > 0) x.lerp(h, cl((s - .12) * 4)) } x.addScaledVector(y, -x.dot(y)).normalize(); const z = x.clone().cross(y); return [Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), Math.acos(cl(u.dot(l), -1, 1)) * (arm ? -1 : 1)] }

export class Player { static lib = { POSE, runPose, base };
  constructor(R, sim) { this.R = R; this.sim = sim; const w = sim.world; this.b = {}; this.mass = 0; this.on = null; this.ev = sim.ev; this.cols = [];
    for (const n of NAMES) { const [c, m, [h, r], L] = PARTS[n], i = m * L * L / 6 + .004, tw = ['pel', 'chest', 'head'].includes(n) ? i : i * .45; const b = w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...c).setAdditionalMassProperties(m, { x: 0, y: 0, z: 0 }, { x: i, y: tw, z: i }, { x: 0, y: 0, z: 0, w: 1 }).setCanSleep(false).setAngularDamping(.25).setSoftCcdPrediction(.3));
      const col = w.createCollider(R.ColliderDesc.capsule(h, r).setDensity(0).setFriction(.35).setRestitution(.05).setCollisionGroups(grp(BODY, ENV | MATE)), b); this.cols.push([n, col]); this.b[n] = b; this.mass += m; b.home = V(...c); b.m = m }
    const an = (n, p) => { const c = PARTS[n][0]; return { x: p[0] - c[0], y: p[1] - c[1], z: p[2] - c[2] } };
    // Rapier 0.21은 구형 관절을 일반 관절로 돌려준다. 모터를 쓰려고 종류를 바로잡는다
    this.j = JOINTS.map(([a, b, p, k]) => { const j = w.createImpulseJoint(R.JointData.spherical(an(a, p), an(b, p)), this.b[a], this.b[b], true); if (!j.configureMotor) Object.setPrototypeOf(j, R.SphericalImpulseJoint.prototype); return [j, a, b, k] });
    this.h = HINGES.map(([a, b, p, lo, hi, k]) => { const j = w.createImpulseJoint(R.JointData.revolute(an(a, p), an(b, p), { x: 1, y: 0, z: 0 }), this.b[a], this.b[b], true); j.setLimits(lo, hi); return [j, a, b, k] });
    this.P = base(); this.put(V(0, 1, 0)) }
  // 몸 전체를 한 자리에 세운다. p 는 발바닥
  put(p, yaw = 0) { this.letGo(); if (this.st == 'climb') this.solid(true); const qq = qy(yaw); for (const n of NAMES) { const b = this.b[n]; b.setTranslation(b.home.clone().applyQuaternion(qq).add(p), true); b.setRotation(qq, true); b.setLinvel(V(), true); b.setAngvel(V(), true) } Object.assign(this, { st: 'air', yaw, face: yaw, go: yaw, tone: 1, limp: 0, air: 0, coy: 0, buf: 0, noG: 0, ph: 0, held: false, spin: 0, turns: 0, land: 0, wet: 0, boost: 0, ground: null, reach: null, spd: 0, dive: 0 }); this.sense() }
  sense() { const c = this.com = V(), v = this.vel = V(); for (const n of NAMES) { const b = this.b[n], k = b.m / this.mass; c.addScaledVector(rv(b), k); v.addScaledVector(lv(b), k) } this.up = V(0, 1, 0).applyQuaternion(rq(this.b.pel)) }
  // 몸 전체에 똑같이 주는 가속도와 회전. 관절에 무리가 가지 않는다
  field(a, w) { for (const n of NAMES) { const b = this.b[n], d = lv(b).addScaledVector(a, DT); if (w) { d.addScaledVector(t1.copy(w).cross(t2.copy(rv(b)).sub(this.com)), DT); b.setAngvel(av(b).addScaledVector(w, DT), true) } b.setLinvel(d, true) } }
  hand(s) { const b = this.b['la' + s]; return HAND.clone().applyQuaternion(rq(b)).add(rv(b)) }
  upright(q, w, max = 1e9) { const e = q.clone().multiply(rq(this.b.pel).invert()); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); return V(e.x, e.y, e.z).multiplyScalar(2 * w * w).addScaledVector(av(this.b.pel), -2 * w).clampLength(0, max) }
  // 자세를 관절 모터의 목표로 바꾼다
  drive(P, k) { if (this.hug) { const d = this.hug, l = d.clone().add(V(.15)), r = d.clone().add(V(-.15)); P = { ...P, ual: l, lal: d.clone(), uar: r, lar: d.clone() } } const tor = P.pel.clone().multiply(P.sp), rel = {}, ang = {}; rel.chest = P.sp; rel.head = P.hd; for (const u in LIMB) { const arm = u[0] == 'u', B = arm ? tor : P.pel, side = X.clone().applyQuaternion(B), [q, a] = limb(P[u], P[LIMB[u]], side, arm); rel[u] = B.clone().invert().multiply(q); ang[u] = a }
    const A = this.R.JointAxis; for (const [j, , b, w] of this.j) { const q = rel[b], s = q.w < 0 ? -1 : 1, f = w * w * k, d = 2 * w * Math.sqrt(k) * .8 + .6; j.configureMotor(A.AngX, 2 * Math.asin(cl(q.x * s, -1, 1)), 0, f, d); j.configureMotor(A.AngY, 2 * Math.asin(cl(q.y * s, -1, 1)), 0, f, d); j.configureMotor(A.AngZ, 2 * Math.asin(cl(q.z * s, -1, 1)), 0, f, d) }
    for (const [j, a, , w] of this.h) j.configureMotor(ang[a], 0, w * w * k, 2 * w * Math.sqrt(k) * .8 + .6) }
  to(p, r) { const k = 1 - Math.exp(-r * DT), P = this.P; for (const n in p) if (n == 'curl') P.curl = lerp(P.curl, p.curl, k); else if (p[n].isQuaternion) P[n].slerp(p[n], k); else P[n].lerp(p[n].normalize(), k) }
  legs(on) { if (this._legs === on) return; this._legs = on; for (const [n, c] of this.cols) if (/^(th|ca)/.test(n)) c.setCollisionGroups(grp(BODY, on ? ENV | MATE : MATE)) }
  solid(on) { for (const [, c] of this.cols) c.setCollisionGroups(grp(BODY, on ? ENV | MATE : 0)); this._legs = undefined }
  // 물에서 단으로 기어오른다. s 는 오르는 쪽(+1 이면 왼쪽 가장자리)
  climb(c, s) { const k = V(s * (c.w + .45), c.y - 1.95, c.z); this.put(k, -s * Math.PI / 2); this.solid(false); this.st = 'climb'; this.cl = { c, s, t: 0 }; this.ev('emerge') }
  climbing() { const { c, s } = this.cl, t = Math.min(1, (this.cl.t += DT) / 1.35), K = [[0, .45, -.95], [.3, .37, -.1], [.62, .16, .52], [.86, -.35, .86], [1, -.6, .96]]; let i = 0; while (i < 3 && t > K[i + 1][0]) i++; const [a, x0, y0] = K[i], [b, x1, y1] = K[i + 1], u = cl((t - a) / (b - a)), e = u * u * (3 - 2 * u), w = 15;
    const to = V(s * (c.w + lerp(x0, x1, e)), c.y + lerp(y0, y1, e), c.z), acc = to.sub(this.com).multiplyScalar(w * w).addScaledVector(this.vel, -2 * w).clampLength(0, 160); acc.y += G; const p = base();
    if (t < .32) { p.sp = qx(.12); two(p, 'ua', [.2, .75, .7], [.02, .35, 1]); two(p, 'th', [.1, -1, -.1], [.04, -1, -.35]) } else if (t < .66) { p.sp = qx(.75); two(p, 'ua', [.3, -.75, .55], [-.05, -1, .25]); p.thl = V(.35, .15, 1); p.cal = V(.1, -1, -.1); p.thr = V(-.08, -1, -.2); p.car = V(-.03, -1, -.4) } else { p.sp = qx(lerp(.8, .1, cl((t - .66) * 3))); two(p, 'ua', [.25, -1, .15], [.05, -1, .35]); p.thl = V(.12, lerp(-.3, -1, cl((t - .66) * 3)), .55); p.cal = V(.04, -1, -.35) } p.curl = .3;
    this.field(acc, this.upright(qy(this.yaw), 12, 300)); this.to(p, 14); this.drive(this.P, .8); if (t >= 1) { this.solid(true); this.st = 'stand'; this.coy = .1; this.tone = 1; this.getup = 0; this.ev('out') } }
  knock(t = .9) { if (this.st == 'wet' || this.st == 'climb') return; this.letGo(); this.st = 'limp'; this.limp = t; this.turns = 0; this.ev('knock') }
  letGo() { if (!this.on) return; for (const j of this.on.js) this.sim.world.removeImpulseJoint(j, true); this.last = this.on.g; this.noG = .45; this.on = null }
  // 손이 닿을 만한 봉이나 밧줄을 찾는다
  find() { const S = rv(this.b.chest).addScaledVector(V(0, 1, 0).applyQuaternion(rq(this.b.chest)), .12); let best = null; for (const g of this.sim.grabs) { if (this.noG > 0 && (g.id == this.last?.id)) continue; const q = rq(g.body), o = rv(g.body), a = g.a.clone().applyQuaternion(q).add(o), b = g.b.clone().applyQuaternion(q).add(o), ab = b.clone().sub(a), t = cl(S.clone().sub(a).dot(ab) / ab.lengthSq()), p = a.addScaledVector(ab, t), d = p.distanceTo(S), dy = p.y - S.y; if (d < 1.5 && dy > -.75 && (!best || d < best.d)) best = { g, p, d, S, ax: ab.normalize() } } return best }
  catch(f) { const { g } = f, bar = g.kind != 'rope', js = []; this.on = { g, js, t: 0, pts: ['l', 'r'].map((s, i) => { const p = f.p.clone(); if (bar) p.addScaledVector(f.ax, (f.ax.x < 0 ? -1 : 1) * (i ? -.19 : .19)); else p.addScaledVector(f.ax, i ? .07 : -.07); return p.sub(rv(g.body)).applyQuaternion(rq(g.body).invert()) }) }; this.st = 'hang'; this.turnsDone(); this.ev('catch', g) }
  turnsDone() { const n = Math.floor((Math.abs(this.turns) + .9) / (Math.PI * 2)); this.turns = 0; if (n > 0) { this.boost = 1.6 + n * .6; this.ev('trick', n) } }
  hold() { const o = this.on, B = o.g.body, q = rq(B), pos = rv(B); o.t += DT; if (o.js.length == 2) return; ['l', 'r'].forEach((s, i) => { if (o['d' + s]) return; const w = o.pts[i].clone().applyQuaternion(q).add(pos), h = this.hand(s), e = w.clone().sub(h), d = e.length(), b = this.b['la' + s]; if (d < .06 || o.t > .22) { if (d > .45) return this.letGo(); o['d' + s] = 1; o.js.push(this.sim.world.createImpulseJoint(this.R.JointData.spherical(o.pts[i], HAND), B, b, true)); return } const vt = B.velocityAtPoint(w), want = e.multiplyScalar(22).add(t1.set(vt.x, vt.y, vt.z)); b.setLinvel(lv(b).lerp(want, .45), true); this.field(want.sub(this.vel).multiplyScalar(6).clampLength(0, 40)) }) }

  step(I) { this.sense(); const S = this.sim, c = this.com, v = this.vel, press = I.hold && !this.held; this.held = I.hold; const inp = V(I.x || 0, 0, I.z || 0).clampLength(0, 1), move = inp.length(); this.noG -= DT; this.boost = Math.max(0, this.boost - DT); this.land = Math.max(0, this.land - DT); if (press) this.buf = .13; else this.buf -= DT;
    if (move > .1) this.go = Math.atan2(inp.x, inp.z); if (I.face != null) { this.face = I.face; if (move <= .1) this.go = I.face } else if (move > .1) this.face = this.go; const dy = Math.atan2(Math.sin(this.face - this.yaw), Math.cos(this.face - this.yaw)); this.yaw += dy * (1 - Math.exp(-(this.st == 'stand' ? 12 : 3) * DT));
    if (this.st == 'climb') return this.climbing();
    // 물
    const wh = S.wave(c.x, c.z); if (this.st != 'wet' && c.y < wh - .12) { this.letGo(); this.st = 'wet'; this.wet = 0; this.ev('splash', { p: c.clone(), v: v.length() }) }
    if (this.st == 'wet') { this.wet += DT; this.legs(true); for (const n of NAMES) { const b = this.b[n], p = rv(b), s = cl((S.wave(p.x, p.z) - p.y + .12) / .3); if (s) b.setLinvel(lv(b).multiplyScalar(1 - (3 + lv(b).length() * .5) * s * DT).add(t1.set(0, G * 1.22 * s * DT, 0)), true) } this.to(POSE.fall(), 3); this.drive(this.P, .06); return }
    // 발밑
    const o = rv(this.b.pel), hit = S.world.castShape(o, Q(), { x: 0, y: -1, z: 0 }, new this.R.Ball(.16), 0, 1.5, true, undefined, grp(BODY, ENV)); let gr = null; if (hit) { const d = hit.time_of_impact ?? hit.toi, B = hit.collider.parent(), n = hit.normal1 || { y: 1 }, p = o.clone(); p.y -= d + .16; const gv = B ? B.velocityAtPoint(p) : { x: 0, y: 0, z: 0 }, tag = S.tags.get(hit.collider.handle); gr = { d: d + .16, B, p, v: V(gv.x, gv.y, gv.z + (tag?.belt || 0)), n, tag } }
    this.gr = gr; const H = .955, near = gr && gr.d < H + .1;
    if (this.st == 'limp') { this.legs(true); this.limp -= DT; this.tone = .035; this.to(POSE.fall(), 4); this.drive(this.P, this.tone); if (this.limp <= 0 && gr && gr.d < 1.1) { this.st = 'stand'; this.tone = .1; this.getup = .55; this.ev('getup') } else if (this.limp < -2.5) this.st = 'air'; return }
    this.tone = Math.min(1, this.tone + DT * 2.2); this.getup = Math.max(0, (this.getup || 0) - DT);
    if (this.st == 'stand') { this.legs(false); if (!gr || gr.d > H + .38) { this.st = 'air'; this.air = 0; this.coy = .19; this.up1 = false } else this.coy = .13;
      if (gr?.tag?.bounce && gr.d < H + .03 && this.st == 'stand') { this.jump(gr.tag.bounce, gr); this.ev('bounce'); return } }
    if (this.st == 'stand') { const fast = this.boost > 0 ? 7.4 : 6, up = 1 - this.getup / .55 * .75, rel = v.clone().sub(gr.v), ext = H - this.dive * .34 - gr.d; let ay = ext * 260 * up - rel.y * 26; ay = cl(ay, -30, 70);
      const want = inp.clone().multiplyScalar(fast * (I.tuck ? .45 : 1) * up), e = want.sub(rel); e.y = 0; const gl = gr.tag?.ice || 1, ah = e.multiplyScalar(11 * gl).clampLength(0, (move > .1 ? 30 : 38) * gl); const a = V(ah.x, ay + G, ah.z); this.dive = lerp(this.dive, I.tuck || this.land > .12 ? 1 : 0, 1 - Math.exp(-14 * DT));
      this.spd = Math.hypot(rel.x, rel.z); const lean = Math.min(this.spd / 6, 1); const k = cl(this.spd / 6); this.ph += this.spd * DT * lerp(3.4, 2.05, k); let p = this.spd > .35 ? runPose(this.ph, cl((this.spd - 1.5) / 4)) : base(); if (this.spd <= .35) { const t = S.t; p.sp = qx(.04 + Math.sin(t * 2.2) * .02) } if (this.dive > .5) { const cr = POSE.crouch(); p = this.spd > .5 ? Object.assign(p, { sp: cr.sp }) : cr }
      const tiltQ = Q().setFromUnitVectors(V(0, 1, 0), V(ah.x * .012, 1, ah.z * .012).normalize()); this.field(a, this.upright(tiltQ.multiply(qy(this.yaw)).multiply(p.pel), 15 * Math.sqrt(up), 420)); this.to(p, 22); this.drive(this.P, this.tone);
      if (gr.B && gr.B.isDynamic()) gr.B.applyImpulseAtPoint(a.multiplyScalar(-this.mass * DT * .8), gr.p, true);
      if (this.buf > 0 && this.getup < .2) this.jump(6.5, gr); return }
    if (this.st == 'air') { this.air += DT; this.coy -= DT; if (this.coy > 0 && this.buf > 0) return this.jump(6.5, null); this.free = Math.max(0, (this.free || 0) - DT); this.legs(this.air > .12 && !this.free); const w = av(this.b.pel), side = X.clone().applyQuaternion(qy(this.yaw)), sp = w.dot(side); this.turns += sp * DT;
      const f = I.hold && this.noG < .3 ? this.find() : null; this.reach = f; if (f) { const pt = f.p, hd = Math.min(this.hand('l').distanceTo(pt), this.hand('r').distanceTo(pt)); if (f.d < .74 || hd < .3) { this.catch(f); return } }
      let p, al = null; if (I.tuck) { p = POSE.tuck(); const dir = Math.abs(sp) > 1.2 ? Math.sign(sp) : inp.z < -.2 ? -1 : 1; al = side.clone().multiplyScalar(cl(dir * 9.5 - sp, -4, 4) * 5); al.addScaledVector(w.clone().addScaledVector(side, -sp), -3) } else { p = f || I.hold ? POSE.reach() : v.y > 1 ? POSE.jump() : POSE.fall(); al = this.upright(qy(this.yaw), this.up.y < .3 && Math.abs(sp) > 3 ? 3 : 6.5, 90) }
      if (f) { const d = f.p.clone().sub(f.S).applyQuaternion(rq(this.b.chest).invert()).normalize(); p.ual = d.clone().add(V(.12)); p.lal = d.clone(); p.uar = d.clone().add(V(-.12)); p.lar = d.clone(); p.pel = Q(); p.sp = Q() }
      const a = inp.multiplyScalar(6.5); { const h = Math.hypot(v.x, v.z), al2 = h > 6.2 ? (v.x * a.x + v.z * a.z) / h : 0; if (al2 > 0) { a.x -= v.x / h * al2 * .9; a.z -= v.z / h * al2 * .9 } } if (f && f.d < 1.35) a.add(f.p.clone().sub(f.S).multiplyScalar(9)); this.field(a, al); this.to(p, 15); this.drive(this.P, 1);
      // 턱에 살짝 못 미치면 짚고 올라선다. 한 번 뛸 때 한 번만
      if (!this.up1 && this.air > .2 && v.y < 1.5 && move > .3 && !f) { const d = V(Math.sin(this.go), 0, Math.cos(this.go)), q = c.clone().addScaledVector(d, .5), feet = c.y - 1.02, r = S.world.castRay(new this.R.Ray({ x: q.x, y: c.y + .35, z: q.z }, { x: 0, y: -1, z: 0 }), 1.3, true, undefined, grp(BODY, ENV)); if (r && r.collider.parent()?.isFixed()) { const top = c.y + .35 - (r.timeOfImpact ?? r.toi), up = top - feet; if (up > .02 && up < 1.15) { this.up1 = true; this.free = .3; const vy = Math.sqrt(2 * G * (up + .22)); for (const n of NAMES) { const b = this.b[n], l = lv(b); l.y += vy - v.y; l.x += (d.x * 3.4 - v.x) * .7; l.z += (d.z * 3.4 - v.z) * .7; b.setLinvel(l, true) } this.ev('mantle') } } }
      if (near && this.air > .16 && v.y - gr.v.y < 1 && gr.n.y > .3) { const fallV = gr.v.y - v.y; if (this.up.y > .3 || (I.tuck && this.up.y > -.1)) { this.st = 'stand'; this.land = Math.min(.32, .1 + fallV * .02); this.turnsDone(); this.ev('land', fallV) } else this.knock(.7) } return }
    if (this.st == 'hang') { this.legs(true); this.hold(); if (!this.on) { this.st = 'air'; this.air = .2; return } const f = V(0, 0, 1), vf = v.z; let k = inp.z * (vf * inp.z > -.4 ? 1 : 0); const spd = v.length(); if (spd > 7.6) k *= .1; const a = f.clone().multiplyScalar(k * 5.6); a.x += inp.x * 1.5; this.field(a); const w = av(this.b.pel); this.turns = 0;
      this.to(swingPose(cl(I.tuck ? 1.5 : vf * .13 * Math.sign(inp.z || 1), -.5, 1.5)), 8); this.drive(this.P, .55);
      if (!I.hold) { const g = this.on.g; this.letGo(); this.st = 'air'; this.air = .12; this.up1 = false; this.coy = 0; this.buf = 0; const k = v.z > 0 ? 1.1 : 1; for (const n of NAMES) this.b[n].setLinvel(lv(this.b[n]).multiplyScalar(k).add(V(0, .6, 0)), true); this.ev('release', g) } } }
  jump(vy, gr) { const u = this.vel.y - (gr?.v.y || 0); this.legs(true); for (const n of NAMES) { const b = this.b[n], l = lv(b); l.y += vy - u; b.setLinvel(l, true) } if (gr?.B?.isDynamic()) gr.B.applyImpulseAtPoint({ x: 0, y: -this.mass * (vy - u) * .4, z: 0 }, gr.p, true); this.st = 'air'; this.air = 0; this.coy = 0; this.buf = 0; this.turns = 0; this.dive = 0; this.up1 = false; this.ev('jump') }
  // 그림을 그릴 때 쓸 자리
  snap(out = []) { for (const n of NAMES) { const b = this.b[n], p = b.translation(), q = b.rotation(); out.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w) } return out }
}
