// 친구와 닿는 일. 친구 몸은 각자 기기에서 계산하므로, 받은 자세를 보고 내 몸(과 내 쪽 밧줄)에만 힘을 준다.
// 화면은 모른다(노드에서도 돈다). sim.mates = [{ i, f: 자세 숫자 77개, v: 가슴 속도, hold: 잡은 친구 번호, rope: 매달린 곳 번호 }]
import { DT, G, M } from './body.js';
const { V, Q, qy, cl, rv, rq, lv } = M, part = (f, k) => V(f[k * 7], f[k * 7 + 1], f[k * 7 + 2]);
const PEL = 0, CHEST = 1, HEAD = 2, HANDS = [4, 6], HAND = V(0, -.195, 0);
export const REACH = 1.15, HOLD_MAX = 2.5, REST = 1.5;
// 보내는 숫자 하나에 둘을 담는다. 아래 4비트는 잡은 친구, 그 위는 매달린 곳. 0은 없음
export const packTouch = (hold, rope) => (hold >= 0 && hold < 6 ? hold + 1 : 0) | (rope >= 0 && rope < 200 ? rope + 1 : 0) << 4;
export const unpackTouch = n => { const h = (n & 15) - 1, r = (n >> 4) - 1; return n > 0 && h < 6 && r < 200 ? { hold: h, rope: r } : { hold: -1, rope: -1 } };
export const touchOf = sim => packTouch(sim.holding ?? -1, sim.p.on ? sim.grabs.indexOf(sim.p.on.g) : -1);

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
      let deep = 0, away = null; for (const x of me) for (const y of them) { const d = x.clone().sub(y), l = d.length(), o = .42 - l; if (o > deep) { deep = o; away = l > 1e-4 ? d.divideScalar(l) : V(1, 0, 0) } }
      if (away) { a.addScaledVector(away, deep * (together(m) ? 60 : 220));
        // 친구가 빠르게 달려와 박으면 넘어진다. 순간이동(다시 시작)은 치지 않는다
        const hit = m.v.dot(away), own = -p.vel.dot(away), s = m.v.length(), safe = sim.safe ??= {}; if (own > 3.5 && own >= hit) safe[m.i] = sim.t + 1.5; if (hit > 3.5 && hit > own - 1 && !(safe[m.i] > sim.t) && s < 14 && !sim.calm && p.st != 'limp' && !together(m)) { sim.calm = 1.5; p.knock(.8); for (const k of Object.values(p.b)) k.setLinvel(lv(k).addScaledVector(m.v, .5).add(V(0, 1.2, 0)), true) } }
      // 붙잡거나 붙잡혔으면 서로 끌린다. 붙잡힌 쪽이 더 세게 끌린다
      const held = m.hold == sim.me && sim.me != null, holds = sim.holding == m.i; if (held || holds) { const d = c.clone().sub(mine), l = d.length(); if (l < 3) { if (l > .55) a.addScaledVector(d.normalize(), Math.min((l - .55) * 120, held ? 42 : 20)); a.addScaledVector(m.v.clone().sub(p.vel).clampLength(0, 8), held ? 2.5 : 1.2) } if (holds) p.hug = d.normalize().applyQuaternion(rq(p.b.chest).invert()) } }
    if (a.lengthSq()) p.field(a.clampLength(0, 45)) }
  // 친구가 매달린 밧줄과 그네는 내 쪽에서도 따라 흔들린다
  for (const m of L) { const g = sim.grabs[m.rope]; if (!g || !g.body.isDynamic()) continue; const h = V(); for (const k of HANDS) { const q = Q(m.f[k * 7 + 3], m.f[k * 7 + 4], m.f[k * 7 + 5], m.f[k * 7 + 6]); h.addScaledVector(HAND.clone().applyQuaternion(q).add(part(m.f, k)), .5) }
    const q = rq(g.body), o = rv(g.body), s = g.a.clone().applyQuaternion(q).add(o), ab = g.b.clone().applyQuaternion(q).add(o).sub(s), at = s.addScaledVector(ab, cl(h.clone().sub(s).dot(ab) / (ab.lengthSq() || 1))), d = h.sub(at); if (d.length() > 4) continue; const v = g.body.velocityAtPoint(at), f = d.multiplyScalar(60).addScaledVector(V(v.x, v.y, v.z), -9).clampLength(0, 36); g.body.applyImpulseAtPoint(f.multiplyScalar(14 * DT), at, true) }
  return sim.eat ? { ...I, hold: false } : I }
