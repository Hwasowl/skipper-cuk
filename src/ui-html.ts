// 앱 창 화면. exe 하나에 묶이도록 문자열로 둔다. window.api는 app.ts가 exposeFunction으로 만든다.
import { APP_PASSWORD_IMAGE } from './help-image.ts';
import { CU12_ICON, CUK_EMBLEM, CUK_ICON, ECYBER_ICON } from './icons.ts';

export const UI_HTML = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>skipper-cuk</title>
<link rel="icon" href="${CUK_ICON}">
<style>
:root{color-scheme:light dark;--bg:#f6f7f9;--card:#fff;--fg:#15181e;--sub:#626b7a;--line:#e3e6ec;--soft:#eef0f4;--accent:#0a3d7c;--on:#fff;--ok:#127a43;--err:#b4232a;--shadow:0 1px 2px #1018280d,0 4px 14px #1018280a}
@media (prefers-color-scheme:dark){:root{--bg:#111317;--card:#1a1d23;--fg:#eceef2;--sub:#9aa3b2;--line:#2b3039;--soft:#242830;--accent:#7fb0f5;--on:#0b1a30;--ok:#5ad38f;--err:#ff8a8f;--shadow:none}}
*{box-sizing:border-box}
body{margin:0;padding:28px 28px 18px;min-height:100vh;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font:14px/1.6 'Segoe UI','Malgun Gothic',sans-serif;word-break:keep-all}
section{flex:1;display:flex;flex-direction:column}
h1{font-size:22px;line-height:1.35;letter-spacing:-.02em;margin:0 0 6px}p{margin:0}.sub{color:var(--sub);font-size:13px}
button,input{font:inherit;color:inherit;border:1px solid var(--line);border-radius:10px;background:var(--card);padding:9px 15px}
button{cursor:pointer;transition:background .12s,border-color .12s,transform .12s}button:hover{background:var(--soft)}button:active{transform:scale(.98)}button:disabled{opacity:.45;cursor:default}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.primary{background:var(--accent);color:var(--on);border-color:var(--accent);font-weight:600}.primary:hover{background:var(--accent);filter:brightness(1.12)}
input{width:100%;padding:11px 13px}label{display:block;margin:16px 0 6px;color:var(--sub);font-size:13px}
.hero{margin:-28px -28px 0;padding:30px 28px 58px;background:#0d2e87;color:#fff}
.brand{display:flex;align-items:center;gap:14px;margin-bottom:30px}.brand img{width:66px;margin:0;border-radius:0}
.brand b{display:block;font-size:21px;letter-spacing:-.01em;line-height:1.3}.brand small{display:block;font-size:10px;letter-spacing:.09em;opacity:.7}
.hero h1{font-size:25px}.hero .sub{color:#fff;opacity:.75}
#home .site:first-of-type{margin-top:-34px}
.site{position:relative;margin-top:14px}
.go{width:100%;display:flex;align-items:center;gap:14px;text-align:left;padding:18px 76px 18px 18px;border-radius:14px;box-shadow:var(--shadow)}.go:hover{border-color:var(--accent);background:var(--card)}
.go b{display:block;font-size:16px}
.icon{flex:none;width:46px;height:46px;border-radius:12px;background:#fff;border:1px solid var(--line);display:grid;place-items:center}.icon img{width:32px;height:32px;margin:0;border-radius:0;object-fit:contain}
.gear{position:absolute;right:14px;top:50%;margin-top:-16px;padding:4px 11px;font-size:12px;color:var(--sub)}
.about{margin-top:auto;padding-top:28px;text-align:center;font-size:12px;color:var(--sub);line-height:1.8}
.about button{border:0;background:none;padding:0;color:var(--accent);text-decoration:underline}
.foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:auto;padding-top:20px}
.err{color:var(--err);font-size:13px;min-height:21px;margin-top:8px}
.track{height:8px;border-radius:4px;background:var(--soft);margin:18px 0 8px;overflow:hidden}#bar{height:8px;border-radius:4px;background:var(--accent);width:0;transition:width .4s}
.row{display:flex;justify-content:space-between;gap:12px;padding:10px 2px;border-top:1px solid var(--line)}
.done{color:var(--ok);font-weight:600}
#log{background:var(--soft);border-radius:10px;padding:12px;height:150px;overflow:auto;white-space:pre-wrap;font:12px/1.6 Consolas,monospace;margin-top:14px}
.step{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:12px}.step button{margin-top:8px}
details{margin-top:10px}summary{cursor:pointer}img{display:block;width:100%;border-radius:10px;margin:8px 0}
[hidden]{display:none!important}
</style>
</head>
<body>
<section id="home">
  <header class="hero">
    <div class="brand"><img src="${CUK_EMBLEM}" alt=""><div><b>가톨릭대학교</b><small>THE CATHOLIC UNIVERSITY OF KOREA</small></div></div>
    <h1>어디 강의를 들을까요?</h1>
    <p class="sub">선택하면 남은 강의를 순서대로 재생해요.</p>
  </header>
  <div class="site"><button class="go" data-site="ecyber"><span class="icon" aria-hidden="true"><img src="${ECYBER_ICON}" alt=""></span><span><b>사이버캠퍼스</b><span class="sub" id="st-ecyber"></span></span></button><button class="gear" data-set="ecyber" aria-label="사이버캠퍼스 계정 설정">설정</button></div>
  <div class="site"><button class="go" data-site="cu12"><span class="icon" aria-hidden="true"><img src="${CU12_ICON}" alt=""></span><span><b>가톨릭공유대학</b><span class="sub" id="st-cu12"></span></span></button><button class="gear" data-set="cu12" aria-label="가톨릭공유대학 계정 설정">설정</button></div>
  <footer class="about">
    개발 JungsooPark · <button data-open="repo">GitHub</button> · <button id="dataDir">저장 폴더 열기</button><br>
    가톨릭대학교와 관련 없는 비공식 도구입니다.<br>사용에 의한 책임은 본인에게 있습니다.
  </footer>
</section>

<section id="login" hidden>
  <h1><span class="sn"></span> 자동 로그인</h1>
  <p class="sub">등록해 두면 다음부터 바로 시작해요. 이 PC의 저장 폴더(login.txt)에 암호화 없이 저장되니 공용 PC에서는 등록하지 마세요.</p>
  <form id="loginForm">
    <label for="uid">아이디</label><input id="uid" autocomplete="off">
    <label for="upw">비밀번호</label><input id="upw" type="password" autocomplete="off">
    <p class="err" id="loginErr" aria-live="polite"></p>
    <div class="foot"><button type="button" id="back">뒤로</button><span><button type="button" id="manual">직접 로그인할게요</button> <button class="primary">저장하고 계속</button></span></div>
  </form>
</section>

<section id="mail" hidden>
  <h1>인증 메일 자동 입력</h1>
  <p class="sub">강의를 열 때 오는 인증번호를 Gmail에서 읽어 대신 입력해요. 인증 메일을 Gmail로 받을 때만 됩니다.</p>
  <div class="step"><p><b>1. 구글 2단계 인증 켜기</b></p><p class="sub">이미 켜져 있으면 넘어가세요.</p><button data-open="security">구글 보안 설정 열기</button></div>
  <div class="step"><p><b>2. 앱 비밀번호 만들기</b></p><p class="sub">이름은 아무거나 적고, 나온 16자리를 복사하세요.</p><button data-open="apppasswords">앱 비밀번호 페이지 열기</button>
    <details><summary class="sub">어떤 걸 복사하나요? (예시 화면)</summary><img src="${APP_PASSWORD_IMAGE}" alt="생성된 앱 비밀번호 창. 가운데 상자에 16자리 비밀번호가 표시되며 예시에서는 가려져 있다."><p class="sub">가운데 16자리를 복사해 아래 칸에 붙여넣으세요. 창을 닫으면 다시 볼 수 없어요.</p></details></div>
  <form id="mailForm">
    <p style="margin-top:12px"><b>3. 여기에 붙여넣기</b></p>
    <label for="gm">Gmail 주소</label><input id="gm" type="email" autocomplete="off">
    <label for="gp">앱 비밀번호 16자리</label><input id="gp" type="password" autocomplete="off">
    <p class="err" id="mailErr" aria-live="polite"></p>
    <div class="foot"><button type="button" id="skipMail">직접 인증할게요</button><button class="primary" id="mailOk">연결 확인하고 시작</button></div>
  </form>
</section>

<section id="run" hidden>
  <p class="sub"><span class="sn"></span> <span id="course"></span></p>
  <h1 id="title">준비 중…</h1>
  <div class="track" role="progressbar" aria-label="강의 진행률" aria-valuemin="0" aria-valuemax="100" id="track"><div id="bar"></div></div>
  <p class="sub" id="time"></p>
  <div id="list" style="margin-top:12px"></div>
  <button class="primary" id="loggedIn" hidden style="margin-top:12px">로그인 완료했어요</button>
  <div id="log" role="log"></div>
  <p class="err" id="runMsg" aria-live="polite"></p>
  <div class="foot"><button id="home2" disabled>처음으로</button><button id="stop">이 강의까지만 듣기</button></div>
</section>

<script>
const $ = (id) => document.getElementById(id);
const names = { ecyber: '사이버캠퍼스', cu12: '가톨릭공유대학' };
let site = 'ecyber', saved = null;

function show(id) {
  for (const s of document.querySelectorAll('section')) s.hidden = s.id !== id;
  document.querySelectorAll('.sn').forEach((e) => (e.textContent = names[site]));
}
async function home() {
  saved = await api.state();
  for (const s of ['ecyber', 'cu12']) $('st-' + s).textContent = saved[s] ? '자동 로그인 설정됨 · 바로 시작' : '처음 한 번 설정이 필요해요';
  show('home');
}
function settings(s) {
  site = s;
  $('uid').value = saved[s] || '';
  $('upw').value = '';
  $('upw').placeholder = saved[s] ? '저장됨 (바꿀 때만 입력)' : '';
  $('loginErr').textContent = '';
  show('login');
}
function afterLogin(manual) {
  if (site !== 'ecyber') return start(manual);
  $('gm').value = saved.gmail || '';
  $('gp').value = '';
  $('gp').placeholder = saved.gmail ? '저장됨 (바꿀 때만 입력)' : '';
  $('mailErr').textContent = '';
  show('mail');
  $('skipMail').onclick = () => start(manual);
  $('mailForm').onsubmit = async (e) => {
    e.preventDefault();
    $('mailOk').disabled = true;
    $('mailErr').textContent = '';
    $('mailOk').textContent = '연결 확인 중…';
    const error = await api.saveMail($('gm').value, $('gp').value);
    $('mailOk').disabled = false;
    $('mailOk').textContent = '연결 확인하고 시작';
    if (error) $('mailErr').textContent = error;
    else start(manual);
  };
}
function start(manual) {
  show('run');
  $('title').textContent = '준비 중…';
  for (const id of ['course', 'time', 'list', 'log', 'runMsg']) $(id).textContent = '';
  $('bar').style.width = '0';
  $('home2').disabled = true;
  $('stop').disabled = false;
  $('loggedIn').hidden = true;
  api.start(site, manual);
}

window.onStatus = (s) => {
  if (s.course !== undefined) $('course').textContent = '· ' + s.course;
  if (s.title !== undefined) $('title').textContent = s.title;
  if (s.time !== undefined) $('time').textContent = s.time;
  if (s.percent !== undefined) {
    $('bar').style.width = s.percent + '%';
    $('track').setAttribute('aria-valuenow', s.percent);
  }
  if (s.lectures) {
    $('list').replaceChildren(...s.lectures.map((l) => {
      const row = document.createElement('div');
      row.className = 'row';
      const name = document.createElement('span');
      name.textContent = l.title;
      const state = document.createElement('span');
      state.textContent = l.done ? '완료' : '대기';
      state.className = l.done ? 'done' : 'sub';
      row.append(name, state);
      return row;
    }));
  }
};
window.onLog = (line) => {
  const log = $('log');
  log.textContent = (log.textContent + line + '\\n').slice(-8000);
  log.scrollTop = log.scrollHeight;
};
window.onNeedLogin = () => { $('loggedIn').hidden = false; $('title').textContent = '브라우저에서 로그인해 주세요'; };
window.onDone = (error) => {
  $('home2').disabled = false;
  $('stop').disabled = true;
  $('loggedIn').hidden = true;
  $('title').textContent = error ? '중간에 멈췄어요' : '끝났어요';
  $('runMsg').textContent = error || '';
};

document.querySelectorAll('[data-site]').forEach((b) => (b.onclick = () => {
  site = b.dataset.site;
  saved[site] ? start(false) : settings(site);
}));
document.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => settings(b.dataset.set)));
document.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => api.open(b.dataset.open)));
$('back').onclick = home;
$('dataDir').onclick = () => api.openDataDir();
$('home2').onclick = home;
$('manual').onclick = () => afterLogin(true);
$('loginForm').onsubmit = async (e) => {
  e.preventDefault();
  const error = await api.saveLogin(site, $('uid').value, $('upw').value);
  if (error) return ($('loginErr').textContent = error);
  saved = await api.state();
  afterLogin(false);
};
$('loggedIn').onclick = () => { $('loggedIn').hidden = true; $('title').textContent = '준비 중…'; api.loggedIn(); };
$('stop').onclick = () => { api.stop(); $('stop').disabled = true; $('runMsg').textContent = '이 강의가 끝나면 멈출게요.'; };
home();
</script>
</body>
</html>`;
