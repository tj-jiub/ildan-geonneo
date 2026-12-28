// 물리 세상 하나. 물결, 뜨는 물건, 장애물, 사람을 1초에 120번 계산한다. 화면은 모른다(노드에서도 돈다).
import { DT, G, ENV, BODY, grp, M, Player } from './body.js';
import { course, vault } from './course.js';
import { meet, solid, touching } from './mates.js';
const { V, Q, rv, rq, lv, av } = M;
// 물결. 셰이더(water.js)도 같은 표를 쓴다: [방향x, 방향z, 촘촘함, 빠르기, 높이]
export const WAVES = [[.35, .94, .42, 1.15, .1], [-.8, .6, .71, 1.6, .055], [.95, -.3, 1.15, 2.1, .03]];
export const wave = (x, z, t) => { let y = 0; for (const [a, b, k, w, h] of WAVES) y += Math.sin((x * a + z * b) * k + t * w) * h; return y };

export class Sim {
  constructor(R, mode = 'course', ev = () => { }, map = 'han') { this.map = map; this.segs = []; this.push = [];
    this.R = R; this.mode = mode; this.t = 0; this.n = 0; this.evs = ev; this.world = new R.World({ x: 0, y: -G, z: 0 }); this.world.timestep = DT; this.world.numSolverIterations = 6;
    this.objs = []; this.grabs = []; this.floats = []; this.kin = []; this.tags = new Map(); this.checks = []; this.check = 0; this.done = false; this.time = 0; this.falls = 0; this.started = false; this.tricks = 0; this.stat = {}; this.ev = (n, d) => { if (n == 'trick') this.tricks += d; this.evs(n, d) };
    (mode == 'vault' ? vault : course)(this); this.p = new Player(R, this); this.spawn() }
  wave(x, z) { return wave(x, z, this.t) }
  // 물건 하나. kind 는 그림 이름, type 은 fixed | dynamic | kin
  add(kind, type, pos, o = {}) { const R = this.R, D = R.RigidBodyDesc, d = type == 'dynamic' ? D.dynamic() : type == 'kin' ? D.kinematicPositionBased() : D.fixed(); d.setTranslation(...pos); if (o.rot) d.setRotation(o.rot); if (type == 'dynamic') d.setCanSleep(false).setLinearDamping(o.ld ?? 0).setAngularDamping(o.ad ?? .3); const body = this.world.createRigidBody(d);
    for (const c of o.cols || []) { const S = R.ColliderDesc, [k, ...a] = c.s, s = k == 'box' ? S.roundCuboid(a[0] - .04, a[1] - .04, a[2] - .04, .04) : k == 'cyl' ? S.roundCylinder(a[0] - .04, a[1] - .04, .04) : k == 'cap' ? S.capsule(a[0], a[1]) : S.ball(a[0]); if (c.p) s.setTranslation(...c.p); if (c.q) s.setRotation(c.q); s.setFriction(c.fr ?? .8).setRestitution(c.re ?? .05).setDensity(0).setMass(c.m ?? 1).setCollisionGroups(grp(ENV, c.ghost ? 0 : ENV | BODY)); const col = this.world.createCollider(s, body); if (c.tag) this.tags.set(col.handle, c.tag) }
    const ob = { kind, body, o, size: o.size, type }; this.objs.push(ob); if (o.float) this.floats.push(ob); if (o.kin) this.kin.push(ob); return ob }
  grab(id, body, a, b, kind = 'bar') { this.grabs.push({ id, body, a: V(...a), b: V(...b), kind }) }
  // 물에 빠졌던 사람은 단 옆으로 기어오르고, 나머지는 단 위에 선다
  spawn(out) { const c = this.checks[this.check] || V(0, 1, 0); if (out && c.w) return this.p.climb(c, c.s || (this.p.com.x > 0 ? 1 : -1)); this.p.put(c.clone().add(V(0, .05, 0))) }
  step(I) { this.t += DT; this.n++; const t = this.t, p = this.p; this.pre?.(I);
    for (const o of this.kin) { const [a, q] = o.o.kin(t); if (a) o.body.setNextKinematicTranslation(a); if (q) o.body.setNextKinematicRotation(q) }
    for (const o of this.floats) { const b = o.body, { pts, k, tie } = o.o.float, m = b.mass(), q = rq(b), c = rv(b); for (const a of pts) { const w = V(...a).applyQuaternion(q).add(c), s = M.cl((this.wave(w.x, w.z) - w.y) / .5 + .5), vv = b.velocityAtPoint(w); if (s > 0) b.applyImpulseAtPoint({ x: -vv.x * s * m * 1.2 * DT / pts.length, y: (k * G * s - vv.y * 3.2 * s) * m * DT / pts.length, z: -vv.z * s * m * 1.2 * DT / pts.length }, w, true) } if (tie) b.applyImpulse({ x: (tie[0] - c.x) * m * 9 * DT, y: 0, z: (tie[1] - c.z) * m * 9 * DT }, true) }
    for (const f of this.push) f(p); solid(this, this.mates); if (this.mates) I = meet(this, I); else { this.holding = null; p.hug = null } p.step(I); const v0 = lv(p.b.chest), h0 = lv(p.b.pel); this.world.step(); const hit = Math.max(lv(p.b.chest).sub(v0).length(), lv(p.b.pel).sub(h0).length()); this.hit = hit; if (hit > 3.6 && !touching(this) && p.st != 'limp' && p.st != 'wet' && p.st != 'hang' && p.st != 'climb') p.knock(.75 + Math.min(.6, hit * .05));
    if (!this.started && (I.x || I.z || I.hold)) { this.started = true; this.ev('start') } if (this.started && !this.done) this.time += DT; this.rule?.();
    if (p.st == 'wet' && p.wet > 1 && !this.done) { this.falls++; this.spawn(true); this.ev('respawn') }
    for (let i = this.check + 1; i < this.checks.length; i++) if (p.st == 'stand' && p.com.z > this.checks[i].z - .8 && Math.abs(p.com.x) < 6) { this.check = i; this.ev('check', i) } }
  free() { this.world.free() }
}
