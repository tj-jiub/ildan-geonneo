// 친구와 닿는 일. 친구 몸은 각자 기기에서 계산하므로, 받은 자세를 보고 내 몸(과 내 쪽 밧줄)에만 힘을 준다.
// 화면은 모른다(노드에서도 돈다). sim.mates = [{ i, f: 자세 숫자 77개, v: 가슴 속도, hold: 잡은 친구 번호, rope: 매달린 곳 번호 }]
import { DT, G, M, NAMES, SHAPE, MATE, BODY, grp } from './body.js';
const { V, Q, qy, cl, rv, rq, lv } = M, part = (f, k) => V(f[k * 7], f[k * 7 + 1], f[k * 7 + 2]);
const PEL = 0, CHEST = 1, HEAD = 2, HANDS = [4, 6], HAND = V(0, -.195, 0);
export const REACH = 1.15, HOLD_MAX = 2.5, REST = 1.5;
// 보내는 숫자 하나에 둘을 담는다. 아래 4비트는 잡은 친구, 그 위는 매달린 곳. 0은 없음
export const packTouch = (hold, rope) => (hold >= 0 && hold < 6 ? hold + 1 : 0) | (rope >= 0 && rope < 200 ? rope + 1 : 0) << 4;
export const unpackTouch = n => { const h = (n & 15) - 1, r = (n >> 4) - 1; return n > 0 && h < 6 && r < 200 ? { hold: h, rope: r } : { hold: -1, rope: -1 } };
export const touchOf = sim => packTouch(sim.holding ?? -1, sim.p.on ? sim.grabs.indexOf(sim.p.on.g) : -1);

// 친구 몸을 내 물리 세상에도 둔다. 받은 자세대로 옮기기만 하는 몸(키네마틱)이라 내 몸이 뚫고 지나가지 못하고, 친구가 움직이면 내가 밀려난다.
// lead: 자세를 받은 뒤 받은 속도로 앞질러 옮기는 최대 시간(초). 한 화면에 물리를 여러 번 돌려도 친구 몸이 뚝뚝 끊기지 않게 한다
// jump: 이보다 멀리 한 번에 옮겨지면 다시 시작(순간이동)으로 보고 밀지 않고 바로 옮긴다(m)
export const SOLID = { lead: .05, jump: 1.2 };
export function solid(sim, L) {
  const w = sim.world, R = sim.R, P = sim.ghosts ??= new Map; if (!P.size && !L?.length) return;
  for (const [i, g] of P) if (!L?.some(m => m.i == i)) { for (const b of g.b) w.removeRigidBody(b); P.delete(i) }
  for (const m of L || []) { let g = P.get(m.i); if (!g) { g = { b: [], c: [], f: null, t0: 0, on: true, fresh: true }; NAMES.forEach((n, k) => { const [h, r] = SHAPE[k], b = w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(m.f[k * 7], m.f[k * 7 + 1], m.f[k * 7 + 2])); g.b.push(b); g.c.push(w.createCollider(R.ColliderDesc.capsule(h, r).setFriction(.35).setRestitution(.05).setCollisionGroups(grp(MATE, BODY)), b)) }); P.set(m.i, g) }
    // 같은 밧줄에 함께 매달렸을 때는 서로 단단히 부딪히지 않고 아래(meet)의 부드러운 밀기만 쓴다
    const on = !(sim.p.on && sim.grabs[m.rope]?.id == sim.p.on.g.id); if (on != g.on) { g.on = on; for (const c of g.c) c.setCollisionGroups(grp(MATE, on ? BODY : 0)) }
    if (g.f !== m.f) { g.f = m.f; g.t0 = sim.t } const age = Math.min(sim.t - g.t0, SOLID.lead), v = m.v || V();
    g.b.forEach((b, k) => { const at = part(m.f, k).addScaledVector(v, age), q = Q(m.f[k * 7 + 3], m.f[k * 7 + 4], m.f[k * 7 + 5], m.f[k * 7 + 6]); if (!(q.lengthSq() > .5)) q.identity(); q.normalize(); if (g.fresh || rv(b).distanceTo(at) > SOLID.jump) { b.setTranslation(at, true); b.setRotation(q, true) } else { b.setNextKinematicTranslation(at); b.setNextKinematicRotation(q) } }); g.fresh = false } }
// 이번 계산에서 내 몸이 친구 몸에 닿았는가. 친구와 부딪혀 넘어지는 일은 meet 이 따로 정하므로, 그냥 세게 부딪혀 넘어지는 규칙에서는 뺀다
export function touching(sim) { if (!sim.ghosts?.size) return false; const w = sim.world, mine = sim.mine ??= new Set(sim.p.cols.map(([, c]) => c.handle)); let hit = false;
  for (const g of sim.ghosts.values()) if (g.on) for (const c of g.c) { w.contactPairsWith(c, o => { if (!hit && mine.has(o.handle)) w.contactPair(c, o, m => { if (m.numContacts() > 0) hit = true }) }); if (hit) return true } return false }

// 조작을 받아, 친구를 붙잡는 동안에는 점프 단추를 가로챈 조작을 돌려준다
export function meet(sim, I) {
  const p = sim.p, L = sim.mates || [], press = I.hold && !sim.was; sim.was = I.hold; sim.rest = Math.max(0, (sim.rest || 0) - DT); sim.calm = Math.max(0, (sim.calm || 0) - DT); if (!I.hold) sim.eat = false; p.hug = null;
  const out = p.st == 'wet' || p.st == 'climb', mine = out ? null : rv(p.b.chest);
  // 새로 붙잡기: 앞에 있는 가장 가까운 친구
  if (press && !sim.rest && (p.st == 'stand' || p.st == 'air' && !p.find())) { const front = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)); let best = REACH, who = null; for (const m of L) { const d = part(m.f, CHEST).sub(mine), l = d.length(); if (l < best && Math.abs(d.y) < .9 && d.setY(0).normalize().dot(front) > .35) { best = l; who = m.i } } if (who != null) { sim.holding = who; sim.held = 0; sim.eat = true; sim.ev('grip', who) } }
  if (sim.holding != null) { const m = L.find(m => m.i == sim.holding); sim.held += DT; if (!m || !I.hold || out || p.st == 'limp' || sim.held > HOLD_MAX || part(m.f, CHEST).distanceTo(mine) > 2.5) { sim.holding = null; sim.rest = REST } }
  if (!out) {
    const a = V(), me = [mine, rv(p.b.pel)], together = m => p.on && sim.grabs[m.rope]?.id == p.on.g.id;
    for (const m of L) { const c = part(m.f, CHEST), them = [c, part(m.f, PEL), part(m.f, HEAD)];
      // 몸 부딪힘. 가장 깊이 겹친 곳 하나로 밀어낸다
      // 몸은 이제 서로 단단히 부딪혀(solid) 가슴끼리 0.42m 안으로 잘 들어오지 않으므로, 부딪혀 넘어지는지는 그보다 조금 넓게(어깨가 닿는 거리) 본다
      let near = 1e9, away = null; for (const x of me) for (const y of them) { const d = x.clone().sub(y), l = d.length(); if (l < near) { near = l; away = l > 1e-4 ? d.divideScalar(l) : V(1, 0, 0) } } const deep = Math.max(0, .42 - near);
      if (near < .52) { if (deep) a.addScaledVector(away, deep * (together(m) ? 60 : 220));
        // 친구가 빠르게 달려와 박으면 넘어진다. 순간이동(다시 시작)은 치지 않는다
        const hit = m.v.dot(away), own = -p.vel.dot(away), s = m.v.length(), safe = sim.safe ??= {}; if (own > 3.5 && own >= hit) safe[m.i] = sim.t + 1.5; if (hit > 3.5 && hit > own - 1 && !(safe[m.i] > sim.t) && s < 14 && !sim.calm && p.st != 'limp' && !together(m)) { sim.calm = 1.5; p.knock(.8); for (const k of Object.values(p.b)) k.setLinvel(lv(k).addScaledVector(m.v, .5).add(V(0, 1.2, 0)), true) } }
      // 붙잡거나 붙잡혔으면 서로 끌린다. 붙잡힌 쪽이 더 세게 끌린다
      const held = m.hold == sim.me && sim.me != null, holds = sim.holding == m.i; if (held || holds) { const d = c.clone().sub(mine), l = d.length(); if (l < 3) { if (l > .55) a.addScaledVector(d.normalize(), Math.min((l - .55) * 120, held ? 42 : 20)); a.addScaledVector(m.v.clone().sub(p.vel).clampLength(0, 8), held ? 2.5 : 1.2) } if (holds) p.hug = d.normalize().applyQuaternion(rq(p.b.chest).invert()) } }
    if (a.lengthSq()) p.field(a.clampLength(0, 45)) }
  // 친구가 매달린 밧줄과 그네는 내 쪽에서도 따라 흔들린다
  for (const m of L) { const g = sim.grabs[m.rope]; if (!g || !g.body.isDynamic()) continue; const h = V(); for (const k of HANDS) { const q = Q(m.f[k * 7 + 3], m.f[k * 7 + 4], m.f[k * 7 + 5], m.f[k * 7 + 6]); h.addScaledVector(HAND.clone().applyQuaternion(q).add(part(m.f, k)), .5) }
    const q = rq(g.body), o = rv(g.body), s = g.a.clone().applyQuaternion(q).add(o), ab = g.b.clone().applyQuaternion(q).add(o).sub(s), at = s.addScaledVector(ab, cl(h.clone().sub(s).dot(ab) / (ab.lengthSq() || 1))), d = h.sub(at); if (d.length() > 4) continue; const v = g.body.velocityAtPoint(at), f = d.multiplyScalar(60).addScaledVector(V(v.x, v.y, v.z), -9).clampLength(0, 36); g.body.applyImpulseAtPoint(f.multiplyScalar(14 * DT), at, true) }
  return sim.eat ? { ...I, hold: false } : I }
