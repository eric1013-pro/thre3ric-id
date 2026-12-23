/* 실제 기기에서 Google 창과 자동 로그인이 되는지 보는 시험 페이지. 확인이 끝나면 내린다.
 * ?emu=1 : PC에서 가짜 로그인 서버로 확인할 때만 쓴다 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, signInWithCredential, GoogleAuthProvider, signInWithPopup, signInAnonymously, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js';
import real from './config.js';

const here = document.body.dataset.page, other = here === 'a' ? 'b' : 'a', $ = s => document.querySelector(s);
const emu = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('emu');
const config = emu ? { projectId: 'demo-t3id', apiKey: 'demo', authDomain: 'localhost' } : real;
$('h1').textContent = `시험 페이지 ${here.toUpperCase()}`;
$('#go').textContent = `${other.toUpperCase()} 페이지 열기`; $('#go').href = `../${other}/${emu ? '?emu=1' : ''}`;

const log = [];
const say = text => { log.push(`${new Date().toLocaleTimeString('ko-KR')} ${text}`); $('#log').textContent = log.slice(-12).join('\n'); };
const mode = matchMedia('(display-mode: standalone)').matches || navigator.standalone ? '홈 화면 앱' : '브라우저';
addEventListener('error', e => say(`오류: ${e.message}`)); addEventListener('unhandledrejection', e => say(`오류: ${e.reason?.code || e.reason}`));

if (!config) say('아직 Firebase 설정이 없습니다.');
else {
  const auth = name => {
    const a = initializeAuth(initializeApp(config, name), { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
    if (emu) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
    return a;
  };
  const id = auth('t3id'), guest = auth(`guest-probe-${here}`);
  const google = new GoogleAuthProvider(); google.setCustomParameters({ prompt: 'select_account' });
  const show = (el, label, u) => { $(el).textContent = `${label}: ${u ? `들어가 있음 (${u.uid.slice(0, 6)})` : '나가 있음'}`; $(el).className = u ? 'on' : ''; };
  onAuthStateChanged(id, u => { show('#id', 'ID', u); say(u ? 'ID로 들어왔습니다' : 'ID가 없습니다'); });
  onAuthStateChanged(guest, u => show('#guest', '게스트', u));
  const run = (el, name, job) => { $(el).onclick = () => job().then(() => say(`${name} 성공`), e => say(`${name} 실패: ${e.code || e.message}`)); };
  run('#in', 'Google 로그인', () => emu ? signInWithCredential(id, GoogleAuthProvider.credential('{"sub":"probe","email":"probe@example.com","email_verified":true}')) : signInWithPopup(id, google));
  run('#out', '로그아웃', () => signOut(id));
  run('#gin', '게스트 로그인', () => signInAnonymously(guest));
  run('#gout', '게스트 로그아웃', () => signOut(guest));
}
/* 복사하는 글에는 이메일이나 계정 번호 전체를 넣지 않는다 */
$('#copy').onclick = async () => { const text = [`페이지 ${here} · ${mode}`, navigator.userAgent, $('#id').textContent, $('#guest').textContent, ...log].join('\n'); try { await navigator.clipboard.writeText(text); say('복사했습니다'); } catch { say('복사가 막혔습니다. 화면을 찍어 주세요'); } };
