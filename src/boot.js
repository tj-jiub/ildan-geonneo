// 여는 화면과 오류 처리. 무거운 부분은 여기서 불러오고, 무엇이 잘못되든 다시 시도할 길을 남긴다.
import '@fontsource/gothic-a1/korean-900.css'; import '@fontsource/gothic-a1/korean-500.css'; import '@fontsource/gothic-a1/latin-900.css'; import '@fontsource/gothic-a1/latin-500.css'; import './style.css';
const $ = q => document.querySelector(q), L = $('#load'), bar = L.querySelector('i'), lt = $('#lt'); let dead = false, ready = false;
export function oops(msg, err) { if (dead) return; dead = true; if (err) console.warn(err); L.hidden = false; L.classList.remove('off'); L.classList.add('bad'); lt.textContent = msg; const b = document.createElement('button'); b.className = 'go'; b.textContent = '다시 시도'; b.onclick = () => location.reload(); L.append(b); b.focus() }
const net = '게임을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.', gen = '문제가 생겨 게임이 멈췄어요. 기록은 남아 있으니 다시 시도해 주세요.';
addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) oops(ready ? gen : net, e.error) }); addEventListener('unhandledrejection', e => { if (e.reason?.name != 'AbortError' && e.reason?.name != 'NotAllowedError') oops(ready ? gen : net, e.reason) });
const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext();
if (!gl) oops('이 브라우저에서는 3D 화면을 열 수 없어요. 크롬, 사파리, 엣지의 최신 버전에서 열어 주세요. 설정에서 하드웨어 가속이 꺼져 있을 수도 있어요.');
else { const slow = setTimeout(() => { if (!ready && !dead) lt.textContent = '인터넷이 느린 것 같아요. 조금만 더 기다려 주세요.' }, 15000); import('./main.js').then(m => m.start({ step: (k, t) => { if (dead) return; bar.style.transform = `scaleX(${k})`; if (t) lt.textContent = t }, oops, gen })).then(() => { ready = true; clearTimeout(slow); L.classList.add('off'); setTimeout(() => { if (!dead) L.hidden = true }, 900) }).catch(e => oops(net, e)) }
