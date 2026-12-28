// 중계석. 캐스터가 상황을 말하고 해설위원이 받는다. 자막은 늘 나오고, 기기에 한국어 목소리가 있으면 소리로도 읽는다.
// 목소리는 기기 안에 든 것만 쓴다(글을 바깥으로 보내는 목소리는 고르지 않는다).
import { TALK, COACH } from './text.js'; import { data as D } from './save.js';
const el = document.querySelector('#say'), syn = window.speechSynthesis; let vs = [], q = [], cur = null, left = 0, gap = 0, since = 9, last = {}, primed = false;
const load = () => { try { vs = (syn?.getVoices() || []).filter(v => /^ko/i.test(v.lang) && v.localService) } catch { vs = [] } }; load(); syn?.addEventListener?.('voiceschanged', load); export const hasVoice = () => vs.length > 0;
const hushVoice = () => { try { syn?.cancel() } catch { } };
// 아이폰은 첫 손짓 안에서 한 번 말해야 그 뒤로 소리가 난다
export function prime() { if (primed || !syn || !D.voice) return; primed = true; load(); try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u) } catch { } }
function voice(who, t) { if (!D.voice || !vs.length || D.sfx < 1) return null; try { const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; u.voice = vs[who == 'h' ? vs.length - 1 : 0]; u.rate = who == 'c' ? 1.28 : 1.14; u.pitch = who == 'c' ? 1.15 : .78; u.volume = Math.min(1, D.sfx / 100 * 1.1); const s = { done: false }; u.onend = u.onerror = () => { s.done = true }; s.u = u; syn.speak(u); return s } catch { return null } }
const fill = (t, o) => t.replace(/\{(\w)\}/g, (_, k) => o?.[k] ?? '');
function next() { const l = q.shift(); if (!l) { cur = null; el.classList.remove('on'); return } const [who, t] = l; el.innerHTML = '<b></b><span></span>'; el.firstChild.textContent = who == 'c' ? '캐스터' : '해설위원'; el.lastChild.textContent = t; el.className = 'on ' + who; const s = voice(who, t); left = Math.max(1.5, .75 + t.length * .085); cur = { s, max: Math.min(7, left + 3) } }
// 자막은 읽을 시간(left)이 지나고 목소리가 끝나면 내린다. 안드로이드 크롬은 목소리가 끝났다는 알림(onend)을 자주 빠뜨려, 기다리는 시간을 읽을 시간 + 3초로 묶는다
// 상황 하나를 말한다. force 면 하던 말을 끊는다
export function say(k, o, force) { const L = TALK[k]; if (!L) return; if (!force && (cur || q.length || since < 1.4)) return; let i = Math.random() * L.length | 0; if (L.length > 1 && i == last[k]) i = (i + 1) % L.length; last[k] = i; put(L[i].map(([w, t]) => [w, fill(t, o)]), force) }
export const coach = k => COACH[k] && !cur && !q.length && put([['h', COACH[k]]]);
function put(l, force) { if (force) hushVoice(); q = [...l]; gap = 0; since = 0; next() }
export function stop() { q = []; cur = null; hushVoice(); el.className = '' }
export function pause(b) { try { b ? syn?.pause() : syn?.resume() } catch { } }
export function update(dt) { since += dt; if (!cur) return; left -= dt; cur.max -= dt; if (left > 0 || (cur.s && !cur.s.done && cur.max > 0)) return; next() }
export const now = () => cur && el.innerText;
