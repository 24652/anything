/* 벤치에서 메이저리그까지 — game logic v5.0 (vanilla JS, no build step) */
(() => {
'use strict';

/* ================= helpers ================= */
const $ = id => document.getElementById(id);
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const chance = p => Math.random() < p;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nz = amp => (Math.random() * 2 - 1) * amp;
const f3 = x => { const s = Number(x).toFixed(3); return s.replace(/^0\./, '.'); };
const interp = (tbl, x) => {
  if (x <= tbl[0][0]) return tbl[0][1];
  for (let i = 0; i < tbl.length - 1; i++) {
    const [x0, y0] = tbl[i], [x1, y1] = tbl[i + 1];
    if (x <= x1) return y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0), 0, 1);
  }
  return tbl[tbl.length - 1][1];
};
function weightedPick(arr, wf) {
  let total = 0; const ws = arr.map(k => { const w = Math.max(0.01, wf(k)); total += w; return w; });
  let r = Math.random() * total;
  for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return arr[i]; }
  return arr[arr.length - 1];
}
const shuffle = a => a.slice().sort(() => Math.random() - 0.5);


/* ================= static data ================= */
const KEY = 'benchToBallon_baseball_v1';
const HS_TEAM = '북부고등학교';
const COLLEGES = ['연세대학교', '고려대학교', '동국대학교', '중앙대학교', '경희대학교'];
const INDIE_TEAM = '독립리그 연합팀';
/* v5.1 — 고교 선택지 (한국 명문 고교 + 미국 아카데미) + 직접 입력 지원 */
const KR_SCHOOLS = ['덕수고등학교', '서울고등학교', '휘문고등학교', '경기고등학교', '충암고등학교', '경북고등학교', '대구고등학교', '상원고등학교', '부산고등학교', '광주제일고등학교', '북일고등학교', '마산용마고등학교', '유신고등학교', '장충고등학교', '배명고등학교'];
const US_SCHOOLS = ['IMG 아카데미', '플로리다 프라임 아카데미', '캘리포니아 베이스볼 아카데미', '미국 공립 고등학교', '미국 사립 고등학교'];
const SCHOOL_DEFAULT = { kr: KR_SCHOOLS[0], us: US_SCHOOLS[0] };
const NATIONS = ['대한민국', '미국', '일본', '대만', '도미니카공화국'];
/* v5.1 — 실제 구단 대표색 (원형 배지 · 결승 스코어보드 · 기록 탭 · 아바타 유니폼 연동) */
const TEAM_COLORS = {
  'LG 트윈스': ['#C30452', '#1A1A1A'], 'SSG 랜더스': ['#CE0E2D', '#FFB81C'], '삼성 라이온즈': ['#074CA1', '#B2D2F0'],
  'KIA 타이거즈': ['#EA0029', '#111111'], 'KT 위즈': ['#1A1A1A', '#E60012'], '한화 이글스': ['#F37321', '#111111'],
  'NC 다이노스': ['#315288', '#C7A76C'], '두산 베어스': ['#131230', '#ED1C24'], '롯데 자이언츠': ['#0B2265', '#E4002B'],
  '키움 히어로즈': ['#570514', '#C9A227'],
  'LA 다저스': ['#1F4E96', '#EF3E42'], '뉴욕 양키스': ['#0C2340', '#C4CED4'], '필라델피아 필리스': ['#E81828', '#002D72'],
  '휴스턴 애스트로스': ['#EB6E1F', '#002D62'], '애틀랜타 브레이브스': ['#CE1141', '#13274F'], '보스턴 레드삭스': ['#BD3039', '#0C2340'],
  '샌디에이고 파드리스': ['#2F241D', '#FFC425'], '텍사스 레인저스': ['#003278', '#C0111F'], '볼티모어 오리올스': ['#DF4601', '#111111'],
  '뉴욕 메츠': ['#002D72', '#FF5910'], '애리조나 다이아몬드백스': ['#A71930', '#E3D4AD'], '클리블랜드 가디언스': ['#00385D', '#E50022'],
  '시카고 컵스': ['#0E3386', '#CC3433'], '밀워키 브루어스': ['#12284B', '#FFC52F'], '시애틀 매리너스': ['#0C2C56', '#005C5C'],
  '탬파베이 레이스': ['#092C5C', '#8FBCE6'], '토론토 블루제이스': ['#134A8E', '#E8291C'], '캔자스시티 로열스': ['#004687', '#BD9B60'],
  '미네소타 트윈스': ['#002B5C', '#D31145'], '디트로이트 타이거즈': ['#0C2340', '#FA4616'], '세인트루이스 카디널스': ['#C41E3A', '#0C2340'],
  '신시내티 레즈': ['#C6011F', '#111111'], '샌프란시스코 자이언츠': ['#FD5A1E', '#27251F'], '피츠버그 파이리츠': ['#FDB827', '#27251F'],
  '워싱턴 내셔널스': ['#AB0003', '#14225A'], 'LA 에인절스': ['#BA0021', '#003263'], '오클랜드 애슬레틱스': ['#003831', '#EFB21E'],
  '마이애미 말린스': ['#00A3E0', '#EF3340'], '콜로라도 로키스': ['#33006F', '#C4CED4'], '시카고 화이트삭스': ['#27251F', '#C4CED4'],
  '연세대학교': ['#003876', '#C8A04A'], '고려대학교': ['#A6192E', '#FFFFFF'], '동국대학교': ['#F58220', '#1B365D'],
  '중앙대학교': ['#0055A5', '#FFFFFF'], '경희대학교': ['#A6192E', '#CDA44B'], '독립리그 연합팀': ['#2E7D5B', '#D9B44A']
};
const EMBLEM_FALLBACK = [['#2563EB', '#93C5FD'], ['#0E7490', '#67E8F9'], ['#7C3AED', '#C4B5FD'], ['#BE185D', '#F9A8D4'], ['#B45309', '#FCD34D'], ['#15803D', '#86EFAC']];
function teamColors(team) {
  const c = TEAM_COLORS[String(team || '').trim()];
  if (c) return { primary: c[0], secondary: c[1] };
  const s = String(team || '');
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const f = EMBLEM_FALLBACK[h % EMBLEM_FALLBACK.length];
  return { primary: f[0], secondary: f[1] };
}
function emblemHTML(team, cls) {
  const c = teamColors(team);
  const ch = esc(String(team || '?').trim().slice(0, 1) || '?');
  return `<span class="emb ${cls || 'emb-inline'}" style="--e1:${c.primary};--e2:${c.secondary}">${ch}</span>`;
}
const KBO_TEAMS = [
  ['LG 트윈스', .57], ['SSG 랜더스', .56], ['삼성 라이온즈', .585], ['KIA 타이거즈', .55], ['KT 위즈', .53],
  ['한화 이글스', .52], ['NC 다이노스', .50], ['두산 베어스', .48], ['롯데 자이언츠', .47], ['키움 히어로즈', .43]
];
const MLB_TEAMS = [
  ['LA 다저스', .61], ['뉴욕 양키스', .59], ['필라델피아 필리스', .59], ['휴스턴 애스트로스', .57], ['애틀랜타 브레이브스', .56],
  ['보스턴 레드삭스', .55], ['샌디에이고 파드리스', .55], ['텍사스 레인저스', .54], ['볼티모어 오리올스', .54], ['뉴욕 메츠', .54],
  ['애리조나 다이아몬드백스', .53], ['클리블랜드 가디언스', .53], ['시카고 컵스', .52], ['밀워키 브루어스', .52], ['시애틀 매리너스', .52],
  ['탬파베이 레이스', .51], ['토론토 블루제이스', .51], ['캔자스시티 로열스', .51], ['미네소타 트윈스', .50], ['디트로이트 타이거즈', .50],
  ['세인트루이스 카디널스', .49], ['신시내티 레즈', .48], ['샌프란시스코 자이언츠', .48], ['피츠버그 파이리츠', .46], ['워싱턴 내셔널스', .45],
  ['LA 에인절스', .43], ['오클랜드 애슬레틱스', .41], ['마이애미 말린스', .40], ['콜로라도 로키스', .39], ['시카고 화이트삭스', .36]
];
const LV = {
  HS: { label: '고교 대회', games: 22, par: 46, avg: .246, slg: .335, era: 4.35 },
  COL: { label: '대학 리그', games: 34, par: 54, avg: .258, slg: .375, era: 4.20 },
  IND: { label: '독립리그', games: 68, par: 58, avg: .258, slg: .365, era: 4.45 },
  KF: { label: 'KBO 퓨처스리그', games: 96, par: 62, avg: .256, slg: .365, era: 4.45 },
  R: { label: 'MLB 루키리그', games: 54, par: 58, avg: .243, slg: .350, era: 4.60 },
  A: { label: '싱글A', games: 108, par: 63, avg: .247, slg: .365, era: 4.40 },
  AA: { label: '더블A', games: 118, par: 68, avg: .248, slg: .378, era: 4.20 },
  AAA: { label: '트리플A', games: 126, par: 73, avg: .253, slg: .400, era: 4.10 },
  KBO: { label: 'KBO 1군', games: 144, par: 71, avg: .262, slg: .378, era: 4.35, pro: true },
  MLB: { label: '메이저리그', games: 162, par: 81, avg: .246, slg: .405, era: 4.05, pro: true }
};
const SKILL = {
  contact: '컨택', power: '파워', eye: '선구안', speed: '주력', field: '수비', clutch: '클러치',
  velo: '구속', control: '제구', break: '변화구', stamina: '스태미나', command: '위기관리', movement: '무브먼트'
};
const BAT_KEYS = ['contact', 'power', 'eye', 'speed', 'field', 'clutch'];
const PIT_KEYS = ['velo', 'control', 'break', 'stamina', 'command', 'movement'];
const BAT_POSITIONS = ['유격수', '중견수', '포수', '3루수', '2루수', '1루수', '좌익수', '우익수'];
const PIT_ROLES = ['선발투수', '중간계투', '마무리투수'];

const BAT_ARCH = [
  { id: 'balanced', name: '밸런스형', tag: '컨택 · 파워 · 수비', mod: { contact: 2, power: 2, eye: 2, speed: 2, field: 2, clutch: 2 } },
  { id: 'slugger', name: '거포형', tag: '파워 · 클러치', mod: { contact: -4, power: 12, eye: 3, speed: -5, field: -4, clutch: 5 } },
  { id: 'contact', name: '교타형', tag: '컨택 · 선구안', mod: { contact: 11, power: -4, eye: 8, speed: -3, field: 0, clutch: 0 } },
  { id: 'five', name: '호타준족형', tag: '컨택 · 주력 · 수비', mod: { contact: 5, power: -3, eye: 0, speed: 10, field: 5, clutch: -2 } },
  { id: 'defense', name: '수비형', tag: '수비 · 주력 · 클러치', mod: { contact: -3, power: -5, eye: 1, speed: 6, field: 12, clutch: 2 } },
  { id: 'clutch', name: '해결사형', tag: '클러치 · 파워', mod: { contact: 0, power: 6, eye: 4, speed: -4, field: -2, clutch: 11 } }
];
const PIT_ARCH = [
  { id: 'balanced', name: '밸런스형', tag: '고른 구위와 제구', mod: { velo: 2, control: 2, break: 2, stamina: 2, command: 2, movement: 2 } },
  { id: 'power', name: '파이어볼러', tag: '구속 · 무브먼트', mod: { velo: 12, control: -4, break: -1, stamina: 3, command: -3, movement: 5 } },
  { id: 'finesse', name: '제구형', tag: '제구 · 위기관리', mod: { velo: -4, control: 11, break: 2, stamina: 3, command: 8, movement: 0 } },
  { id: 'breaker', name: '마구형', tag: '변화구 · 무브먼트', mod: { velo: 0, control: -2, break: 12, stamina: 2, command: -3, movement: 7 } },
  { id: 'horse', name: '이닝이터', tag: '스태미나 · 제구', mod: { velo: 2, control: 4, break: 0, stamina: 11, command: 4, movement: -2 } },
  { id: 'closer', name: '마무리형', tag: '구속 · 위기관리', mod: { velo: 6, control: 3, break: 3, stamina: -5, command: 9, movement: 2 } }
];
const STYLES = [
  { id: 'balanced', name: '밸런스형', desc: '능력치가 고르게 성장합니다.' },
  { id: 'power', name: '파워형', desc: '장타력·구속에 강점.' },
  { id: 'precision', name: '정교형', desc: '컨택·선구안·제구에 강점.' },
  { id: 'athletic', name: '운동능력형', desc: '주력·수비·스태미나에 강점.' }
];
const GROWTH_TRAITS = {
  early: { name: '조숙형', desc: '10대 후반~20대 초반에 빠르게 크고 그 뒤 둔화됩니다.' },
  normal: { name: '표준형', desc: '평균적인 성장 곡선을 그립니다.' },
  late: { name: '만개형', desc: '20대 중후반까지 꾸준히 성장합니다.' },
  steady: { name: '장수형', desc: '노화가 느려 30대에도 기량이 유지됩니다.' }
};
const STAGES = ['벤치', '주전', 'KBO', 'MLB', '명예의 전당'];



/* ================= state & storage ================= */
const THEME_KEY = 'benchToBallon_theme_v1';
const ADMIN_KEY = 'benchToBallon_admin_v1';
const ADMIN_CODE = 'joonmin';
const AUTO_MS = 2900;

let slots = [null, null, null];
let state = null;
let slot = 0;
let navKey = 'home';
let cd = null;              // creation draft
let sigCb = null;           // signature modal confirm callback
let sheetCb = null;         // unified bottom-sheet OK callback
let sheetCancelCb = null;   // unified bottom-sheet cancel callback
let pendingPick = null;     // decision row waiting for the sheet's 선택하기
let decisionOpen = false;   // "다음 진로" full-screen flow
let autoTimer = null;
let adminDefault = false;
let verTapCount = 0, verTapTime = 0;
let focusDraft = [];        // focus sheet draft selection

function readSlots() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    slots = Array.isArray(raw) ? [0, 1, 2].map(i => raw[i] || null) : [null, null, null];
  } catch (e) { slots = [null, null, null]; }
}
function save() {
  if (!state) return;
  slots[slot] = {
    name: state.p.name, stage: phaseName(state.p), team: state.p.team,
    year: state.p.year, age: state.p.age, ovr: state.p.overall,
    updated: new Date().toISOString(), state
  };
  try { localStorage.setItem(KEY, JSON.stringify(slots)); }
  catch (e) { toast('저장 공간이 부족합니다. 백업 파일을 내려받아 주세요.'); }
  renderHomeSlots();
}
function toast(t) {
  const el = $('toast'); if (!el) return;
  el.textContent = t; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2200);
}
function scrollTopSoon() {
  const go = () => { try { window.scrollTo(0, 0); } catch (e) {} };
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(go);
  setTimeout(go, 30);
}
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = $(id); if (el) el.classList.add('active');
  document.body.dataset.screen = id;
  try { window.scrollTo(0, 0); } catch (e) {}
}
function news(msg, kind) {
  if (!state) return;
  state.p.news.unshift({ year: state.p.year, age: state.p.age, msg, kind: kind || 'news' });
  if (state.p.news.length > 40) state.p.news.length = 40;
}
function story(text) {
  if (!state) return;
  const p = state.p;
  if (p.story.some(s => s.text === text)) return;
  p.story.push({ year: p.year, age: p.age, text });
}

/* ================= theme (dark default ↔ light) ================= */
function currentTheme() {
  const el = typeof document !== 'undefined' ? document.documentElement : null;
  const t = el && el.getAttribute ? el.getAttribute('data-theme') : null;
  return t === 'light' ? 'light' : 'dark';
}
function applyTheme(t) {
  const v = t === 'light' ? 'light' : 'dark';
  const el = typeof document !== 'undefined' ? document.documentElement : null;
  if (el && el.setAttribute) el.setAttribute('data-theme', v);
  try { localStorage.setItem(THEME_KEY, v); } catch (e) {}
  try {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && meta.setAttribute) meta.setAttribute('content', v === 'light' ? '#f2f4f8' : '#0f1116');
  } catch (e) {}
  const ic = $('themeIcon'); if (ic) ic.textContent = v === 'light' ? '🌙' : '☀️';
  const ich = $('themeIconHome'); if (ich) ich.textContent = v === 'light' ? '🌙' : '☀️';
}
function toggleTheme() {
  const next = currentTheme() === 'light' ? 'dark' : 'light';
  applyTheme(next);
  toast(next === 'light' ? '라이트 모드로 바꿨어요 ☀️' : '다크 모드로 바꿨어요 🌙');
  return next;
}

/* ================= unified bottom-sheet modal =================
   Every dialog in the game goes through openSheet(). Its buttons carry
   data-action="sheetCancel" / data-action="sheetOk" and those actions are
   handled FIRST in handleAction() — before any `if (!state) return` guard,
   so they work on the home/create screens where no career is loaded. */
function openSheet(cfg) {
  cfg = cfg || {};
  sheetCb = typeof cfg.onOk === 'function' ? cfg.onOk : null;
  sheetCancelCb = typeof cfg.onCancel === 'function' ? cfg.onCancel : null;
  const m = $('modal');
  if (!m) return;
  const cancelText = cfg.cancelText == null ? '닫기' : cfg.cancelText;
  const okText = cfg.okText == null ? '선택하기' : cfg.okText;
  const btns = [];
  if (!cfg.hideCancel) btns.push(`<button type="button" class="btn-cancel" data-action="sheetCancel">${esc(cancelText)}</button>`);
  if (!cfg.hideOk) btns.push(`<button type="button" class="${cfg.okKind === 'danger' ? 'btn-danger' : 'btn-ok'}" data-action="sheetOk">${esc(okText)}</button>`);
  m.innerHTML = `<h2 class="sheet-title">${esc(cfg.title || '')}</h2>` +
    (cfg.desc ? `<p class="sheet-desc">${esc(cfg.desc)}</p>` : '') +
    (cfg.body || '') +
    (btns.length ? `<div class="sheet-actions ${btns.length === 1 ? 'one' : ''}">${btns.join('')}</div>` : '');
  const bg = $('modalBg'); if (bg) bg.classList.add('open');
}
function closeSheet() {
  const bg = $('modalBg'); if (bg) bg.classList.remove('open');
  sheetCb = null; sheetCancelCb = null;
}
function closeModal() { closeSheet(); }
function confirmSheet(title, desc, opts) {
  opts = opts || {};
  openSheet({
    title, desc,
    cancelText: opts.cancelText || '취소', okText: opts.okText || '확인', okKind: opts.okKind || '',
    onOk: opts.onOk || null, onCancel: opts.onCancel || null
  });
}
function confirmModal(title, desc, cb) { confirmSheet(title, desc, { onOk: cb }); }
function runSheetOk() {
  const cb = sheetCb;
  closeSheet();
  if (cb) cb();
}
function runSheetCancel() {
  const cb = sheetCancelCb;
  closeSheet();
  if (cb) cb();
}

/* ================= player helpers ================= */
function calcOvr(p) {
  const b = p.bat.contact * .24 + p.bat.power * .22 + p.bat.eye * .16 + p.bat.speed * .12 + p.bat.field * .16 + p.bat.clutch * .10;
  const q = p.pit.velo * .22 + p.pit.control * .25 + p.pit.break * .20 + p.pit.stamina * .10 + p.pit.command * .13 + p.pit.movement * .10;
  if (p.position === 'batter') return Math.round(b);
  if (p.position === 'pitcher') return Math.round(q);
  return Math.round((b + q) / 2 - 2);
}
function relevantKeys(p) {
  if (p.position === 'batter') return BAT_KEYS;
  if (p.position === 'pitcher') return PIT_KEYS;
  return BAT_KEYS.concat(PIT_KEYS);
}
function getStat(p, k) { return (BAT_KEYS.includes(k)) ? p.bat[k] : p.pit[k]; }
function addStat(p, k, n, diffs) {
  const isBat = BAT_KEYS.includes(k);
  if (p.position === 'batter' && !isBat) return 0;
  if (p.position === 'pitcher' && isBat) return 0;
  const obj = isBat ? p.bat : p.pit;
  const old = obj[k];
  obj[k] = clamp(old + n, 25, Math.min(99, p.potential));
  const d = obj[k] - old;
  if (diffs && d) diffs[k] = (diffs[k] || 0) + d;
  return d;
}
function pitRole(p) {
  if (p.role === '중간계투') return 'RP';
  if (p.role === '마무리투수') return 'CP';
  return 'SP';
}
function levelKey(p) {
  if (p.phase === 'school') return 'HS';
  if (p.phase === 'college') return 'COL';
  if (p.phase === 'indie') return 'IND';
  if (p.phase === 'minor') return p.league === 'KBO' ? 'KF' : (['R', 'A', 'AA', 'AAA'][p.level] || 'AA');
  if (p.phase === 'pro') return p.league === 'KBO' ? 'KBO' : 'MLB';
  return 'HS';
}
function phaseName(p) {
  return ({
    school: '고교 ' + p.grade + '학년', college: '대학 ' + p.collegeYear + '학년', indie: '독립리그',
    minor: p.levelName || '마이너리그', pro: p.league === 'MLB' ? '메이저리그' : 'KBO 1군', route: '진로 선택', retired: '은퇴'
  })[p.phase] || p.phase;
}
function teamStrength(league, team) {
  if (state && state.god && state.god.teamStr && typeof state.god.teamStr[team] === 'number') return state.god.teamStr[team];
  const arr = league === 'MLB' ? MLB_TEAMS : league === 'KBO' ? KBO_TEAMS : null;
  if (!arr) return 0.5;
  const t = arr.find(x => x[0] === team);
  return t ? t[1] : 0.5;
}
function seasonCfg(p) {
  const key = levelKey(p), L = LV[key];
  const lg = (p.phase === 'minor' || p.phase === 'pro') ? p.league : '';
  return { key, label: L.label, games: L.games, par: L.par, baseAvg: L.avg, baseSlg: L.slg, baseEra: L.era, pro: !!L.pro, teamStr: teamStrength(lg, p.team) };
}
function moneyText(p, amt) {
  if (p.league === 'MLB' || (p.phase === 'minor' && p.league === 'MLB')) {
    const usd = amt * 10000 / 1400;
    return usd >= 1e6 ? '$' + (usd / 1e6).toFixed(2) + 'M' : '$' + Math.round(usd / 1000) + 'K';
  }
  if (amt >= 10000) return (amt / 10000).toFixed(1).replace(/\.0$/, '') + '억 원';
  return amt.toLocaleString() + '만 원';
}
function usdText(amt) {
  const usd = (Number(amt) || 0) * 10000 / 1400;
  return usd >= 1e6 ? '$' + (usd / 1e6).toFixed(2) + 'M' : '$' + Math.round(usd / 1000) + 'K';
}
function fmtAvg(x) { return f3(x); }
function fmtEra(x) { return Number(x).toFixed(2); }

function makePlayer(o) {
  return {
    name: o.name, nation: o.nation, hand: o.hand, position: o.position, role: o.role, style: o.style, arch: o.arch,
    photo: null, school: o.school || HS_TEAM,
    age: 16, year: 2026, phase: 'school', grade: 1, collegeYear: 0,
    league: '고교', team: HS_TEAM, levelName: '', level: 0,
    bat: o.bat, pit: o.pit, potential: o.potential, trait: o.trait, overall: 0, peakOvr: 0,
    fatigue: 12, condition: 82, morale: 70, fame: 0, coachTrust: 32, training: 2,
    contract: 0, salary: 0, yearsAtTeam: 0, scout: 0, rookieFlag: false, draftNote: '',
    totals: { seasons: 0, games: 0, ab: 0, h: 0, hr: 0, rbi: 0, r: 0, sb: 0, bb: 0, ip: 0, er: 0, w: 0, l: 0, so: 0, sv: 0, awards: 0, mvp: 0, cy: 0, gg: 0, allstar: 0, titles: 0, roy: 0, ballon: 0, natTitles: 0 },
    hist: [], news: [], story: [], trophies: []
  };
}

/* ================= stage ================= */
function stageIndex(p) {
  const t = p.totals;
  if (t.ballon > 0 || legacyScore(p) >= 230) return 4;
  if (p.phase === 'pro') return p.league === 'MLB' ? 3 : 2;
  if (t.seasons > 0 || p.phase === 'minor' || p.phase === 'indie') return 1;
  return 0;
}


/* ================= creation ================= */
const AV_COUNT = 12;
/* v5.1 — 24×24 레트로 도트 픽셀 아트 야구 선수 아바타 12종 (순수 <rect> + crispEdges, 곡선/그라디언트 없음) */
const AV_PALETTES = [
  { name: "blue-cap", bg1: "#1e3a6e", bg2: "#162c55", skin: "#f2c9a0", skinSh: "#d39a6e", hair: "#1c1917", hairHi: "#3b302a", jersey: "#f1f5fb", jerseySh: "#c8d4e6", trim: "#1d4ed8", cap: "#1d4ed8", capSh: "#173a9c", logo: "#ffffff", acc: "#f59e0b", dark: "#0f172a", decor: "diag", hairStyle: "short", accKind: "cap", expr: "smile", uniform: "vneck" },
  { name: "green-buzz", bg1: "#14532d", bg2: "#0e3b20", skin: "#e7b68c", skinSh: "#c98f62", hair: "#2a1a10", hairHi: "#4a3020", jersey: "#f4f7f2", jerseySh: "#cfdcc9", trim: "#15803d", cap: "#15803d", capSh: "#0f5c2c", logo: "#fde68a", acc: "#fde68a", dark: "#0f172a", decor: "dots", hairStyle: "buzz", accKind: "none", expr: "serious", uniform: "stripe" },
  { name: "orange-helmet", bg1: "#7c2d12", bg2: "#5c1f0b", skin: "#f6d2b0", skinSh: "#d9ad85", hair: "#3b2415", hairHi: "#5c3a24", jersey: "#fff7ed", jerseySh: "#e6d3bd", trim: "#ea580c", cap: "#c2410c", capSh: "#8a2c08", logo: "#fed7aa", acc: "#fde68a", dark: "#0f172a", decor: "soft", hairStyle: "wave", accKind: "helmet", expr: "smirk", uniform: "raglan" },
  { name: "purple-curly", bg1: "#4c1d95", bg2: "#35146b", skin: "#c98f63", skinSh: "#a56f47", hair: "#12100e", hairHi: "#2a2521", jersey: "#eef0fb", jerseySh: "#c6cbe6", trim: "#7c3aed", cap: "#7c3aed", capSh: "#5b21b6", logo: "#ede9fe", acc: "#ede9fe", dark: "#0f172a", decor: "check", hairStyle: "curly", accKind: "headband", expr: "grin", uniform: "vneck" },
  { name: "crimson-band", bg1: "#7f1d1d", bg2: "#5c1414", skin: "#f3c9a3", skinSh: "#d9a074", hair: "#0f1116", hairHi: "#2c2f36", jersey: "#f5f7fa", jerseySh: "#cdd4de", trim: "#dc2626", cap: "#dc2626", capSh: "#991b1b", logo: "#ffffff", acc: "#fbbf24", dark: "#0f172a", decor: "dots", hairStyle: "twoblock", accKind: "headband", expr: "smile", uniform: "stripe" },
  { name: "cyan-eye", bg1: "#0c4a6e", bg2: "#08344f", skin: "#a56a3f", skinSh: "#7f4c27", hair: "#100d0b", hairHi: "#2b2520", jersey: "#ecfeff", jerseySh: "#bfe6ea", trim: "#0891b2", cap: "#0e7490", capSh: "#0a5568", logo: "#cffafe", acc: "#fde68a", dark: "#0f172a", decor: "diag", hairStyle: "buzz", accKind: "eyeblack", expr: "serious", uniform: "raglan" },
  { name: "gold-mop", bg1: "#713f12", bg2: "#522d0c", skin: "#f6d2b0", skinSh: "#d9ad85", hair: "#8a5a24", hairHi: "#b07a36", jersey: "#1e2740", jerseySh: "#151b2e", trim: "#f3d27a", cap: "#1e2740", capSh: "#111827", logo: "#f3d27a", acc: "#f3d27a", dark: "#0b0f1a", decor: "soft", hairStyle: "mop", accKind: "none", expr: "smirk", uniform: "away" },
  { name: "indigo-helm", bg1: "#1e3a8a", bg2: "#16296b", skin: "#e7b68c", skinSh: "#c98f62", hair: "#2b1a10", hairHi: "#4a2f1d", jersey: "#f8f4ec", jerseySh: "#d8cfbd", trim: "#4f46e5", cap: "#4338ca", capSh: "#312e81", logo: "#c7d2fe", acc: "#c7d2fe", dark: "#0f172a", decor: "check", hairStyle: "curly", accKind: "helmet", expr: "wink", uniform: "vneck" },
  { name: "rust-shades", bg1: "#9a3412", bg2: "#74250d", skin: "#8f5a34", skinSh: "#6b3f21", hair: "#0d0b09", hairHi: "#2a2520", jersey: "#ffffff", jerseySh: "#d9d2c7", trim: "#ea580c", cap: "#9a3412", capSh: "#6b2410", logo: "#ffedd5", acc: "#ffedd5", dark: "#0f172a", decor: "dots", hairStyle: "short", accKind: "shades", expr: "smile", uniform: "stripe" },
  { name: "sea-pony", bg1: "#134e4a", bg2: "#0d3a37", skin: "#f3c9a3", skinSh: "#d9a074", hair: "#402b1c", hairHi: "#6b4a30", jersey: "#f0fdfa", jerseySh: "#c5e0dc", trim: "#0f766e", cap: "#115e59", capSh: "#0a4340", logo: "#ccfbf1", acc: "#ccfbf1", dark: "#0f172a", decor: "diag", hairStyle: "pony", accKind: "headband", expr: "grin", uniform: "raglan" },
  { name: "pink-wave", bg1: "#831843", bg2: "#5f0f31", skin: "#e0a97c", skinSh: "#c0885a", hair: "#1a1116", hairHi: "#3a2a33", jersey: "#f5eff3", jerseySh: "#d8c5d2", trim: "#db2777", cap: "#9d174d", capSh: "#6b0f35", logo: "#fbcfe8", acc: "#fbcfe8", dark: "#0f172a", decor: "soft", hairStyle: "wave", accKind: "headband", expr: "wink", uniform: "vneck" },
  { name: "teal-cap", bg1: "#0f766e", bg2: "#0a524c", skin: "#f0c19a", skinSh: "#d39c70", hair: "#231912", hairHi: "#413024", jersey: "#13233c", jerseySh: "#0c1728", trim: "#38bdf8", cap: "#13233c", capSh: "#0b1524", logo: "#38bdf8", acc: "#38bdf8", dark: "#08101c", decor: "check", hairStyle: "twoblock", accKind: "capSide", expr: "smirk", uniform: "away" },
];
const AV_DECOR = {
  soft: [
    "bbbbbbb.................",
    "bbbbbb..................",
    "bbbbb...................",
    "bbbb....................",
    "bbb.....................",
    "bb......................",
    "b.......................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    ".....................bbb",
    "....................bbbb",
    "...................bbbbb",
    "..................bbbbbb",
    ".................bbbbbbb",
    ".................bbbbbbb",
    ".................bbbbbbb"
  ],
  dots: [
    "........................",
    "........................",
    "..b.....b.....b.....b...",
    "........................",
    "........................",
    ".....b.....b.....b.....b",
    "........................",
    "........................",
    "..b.....b.....b.....b...",
    "........................",
    "........................",
    ".....b.....b.....b.....b",
    "........................",
    "........................",
    "..b.....b.....b.....b...",
    "........................",
    "........................",
    ".....b.....b.....b.....b",
    "........................",
    "........................",
    "..b.....b.....b.....b...",
    "........................",
    "........................",
    ".....b.....b.....b.....b"
  ],
  check: [
    "bb..bb..bb..bb..bb..bb..",
    "bb..bb..bb..bb..bb..bb..",
    "..bb..bb..bb..bb..bb..bb",
    "..bb..bb..bb..bb..bb..bb",
    "bb..bb..bb..bb..bb..bb..",
    "bb..bb..bb..bb..bb..bb..",
    "..b...................bb",
    "..b...................bb",
    "bb...................b..",
    "bb...................b..",
    "..b...................bb",
    "..b...................bb",
    "bb...................b..",
    "bb...................b..",
    "..b...................bb",
    "..b...................bb",
    "bb...................b..",
    "bb...................b..",
    "..b...................bb",
    "..bb..bb..bb..bb..bb..bb",
    "bb..bb..bb..bb..bb..bb..",
    "bb..bb..bb..bb..bb..bb..",
    "..bb..bb..bb..bb..bb..bb",
    "..bb..bb..bb..bb..bb..bb"
  ],
  diag: [
    "b......b......b......b..",
    "......b......b......b...",
    ".....b......b......b....",
    "....b......b......b.....",
    "...b......b......b......",
    "..b......b......b.......",
    ".b......b......b........",
    "b......b......b.........",
    "......b......b..........",
    ".....b......b...........",
    "....b......b............",
    "...b......b.............",
    "..b......b..............",
    ".b......b...............",
    "b......b................",
    "......b.................",
    ".....b..................",
    "....b...................",
    "...b....................",
    "..b.....................",
    ".b......................",
    "b.......................",
    "........................",
    "........................"
  ],
};
const AV_BASE = [
    "........................",
    "........................",
    "........................",
    "........................",
    ".......sSSSSSSSSs.......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    "......sSSSSSSSSSSs......",
    ".......sSSSSSSSSs.......",
    "........sSSSSSSs........",
    ".........sSSSSs.........",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................",
    "........................"
  ];
const AV_EARS = {"9": [5, 18], "10": [5, 18]};
const AV_UNIFORMS = {
  vneck: [
    "....uuUUUUsSSsUUUUuu....",
    "...uUUUUUUVCCVUUUUUUu...",
    "..uUUUUUUUUVVUUUUUUUUu..",
    "..UUUUUUUUUuUUUUUUUUUU..",
    "..UUUUUUUUUBUUUUUUUUUU..",
    ".uUUUUUUUUuUUUUUUUUUUUu.",
    ".uUUUUUUUUUBUUUUUUUUUUu."
  ],
  stripe: [
    "....uuUUUUsSSsUUUUuu....",
    "...uUuUUuUVCCVUuUUuUu...",
    "..uUuUUuUUUVVUUuUUuUUu..",
    "..UuUUuUUuUuUUuUUuUUUU..",
    "..UuUUuUUuBUuUUuUUuUUU..",
    ".uUuUUuUUuUuUUuUUuUUuU..",
    ".uUuUUuUUuBUuUUuUUuUUu.."
  ],
  raglan: [
    "....uuUUUUsSSsUUUUuu....",
    "...VVVVUUUVCCVUUUUVVVV...",
    "..VVVVVVUUUVVUUUVVVVVV..",
    "..VVVVUUUUUuUUUUVVVVVV..",
    "..VVVUUUUUUBUUUUVVVVVV..",
    ".uVVVUUUUUuUUUUUVVVVVu..",
    ".uVVVUUUUUUBUUUUUVVVVu.."
  ],
  away: [
    "....uuuuuusSSsuuuuuu....",
    "...uVVVVVUVCCVUVVVVVu...",
    "..uVVUUUUUUVVUUUUUUVVu..",
    "..uVUUUUUUUuUUUUUUUUVu..",
    "..uVUUUUUUUBUUUUUUUUVu..",
    ".uVVUUUUUUBUUUUUUUUUVVu.",
    ".uVVUUUUUuUUUUUUUUUUVVu."
  ],
};
const AV_EXPR = {
  smile: {7: "......sKKKSSSSKKKs......", 8: "......sSWKSSSSKWKs......", 9: "......sSKKSSSSKKs.......", 10: "......sSSSssSSSSSs......", 11: "......sSSSssSSSSSs......", 12: "......sSSSSSSSSSSs......", 13: "......sSSMMMMMMSSs......"},
  smirk: {7: "......sKKKSSSSKKKs......", 8: "......sSWKSSSSKWKs......", 9: "......sSKKSSSSKKs.......", 10: "......sSSSssSSSSSs......", 11: "......sSSSssSSSSSs......", 12: "......sSSSSSSSSMSs......", 13: "......sSSSSMMMMSSs......"},
  serious: {7: "......sSKKSSSSKKKs......", 8: "......sSWKSSSSKWKs......", 9: "......sSKKSSSSKKs.......", 10: "......sSSSssSSSSSs......", 11: "......sSSSssSSSSSs......", 12: "......sSSSSSSSSSSs......", 13: "......sSSSMMMMSSSs......"},
  wink: {7: "......sKKKSSSSKKKs......", 8: "......sSWKSSSSKKKs......", 9: "......sSKKSSSSSSs.......", 10: "......sSSSssSSSSSs......", 11: "......sSSSssSSSSSs......", 12: "......sSSSSSSSSSSs......", 13: "......sSSMMMMMMSSSs......"},
  grin: {7: "......sKKKSSSSKKKs......", 8: "......sSWKSSSSKWKs......", 9: "......sSSSSSSSSSSs......", 10: "......sSSSssSSSSSs......", 11: "......sSSSssSSSSSs......", 12: "......sSSMWWWWWMSSs......", 13: "......sSSMMMMMMSSs......"},
};
const AV_HAIR = {
  short: [
    "........................",
    "........................",
    "........DDDDDDDD........",
    "......DDDDDDDDDDDD......",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDDDddDDDDDD.....",
    "......DDDDDDDDDDDD......",
    "......dDDDDDDDDDDd......"
  ],
  twoblock: [
    "........................",
    "........................",
    ".......DDDDDDDDDD.......",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDDDDDDDDDDD.....",
    "......DDDDDDDDDDDD......"
  ],
  wave: [
    "........................",
    "........DDDDD..DD.......",
    "......DDDDDDDDDDDD......",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDdDDDDDDDDD.....",
    ".....DDDDDDDDDdDDDD.....",
    "......DDDDDDDDDDDD......",
    "......dDDDDDDDDDDD......"
  ],
  curly: [
    "........................",
    ".......DD..DD..DD.......",
    ".....DDDDDDDDDDDDDD.....",
    "....DDDDDDDDDDDDDDDD....",
    "....DDDDDDDDDDDDDDDD....",
    "....DDDDDDDDDDDDDDDD....",
    ".....DDDDDDDDDDDDDD.....",
    "......DDDDDDDDDDDD......"
  ],
  buzz: [
    "........................",
    "........................",
    "........DDDDDDDD........",
    ".......DDDDDDDDDD.......",
    "......DDDDDDDDDDDD......",
    "......DDDDDDDDDDDD......",
    "......dDDDDDDDDDDd......",
    "......DDDDDDDDDDDD......"
  ],
  mop: [
    "........................",
    "........DDDDDDDD........",
    "......DDDDDDDDDDDD......",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDddddDDDDDD.....",
    "......DDDDDDDDDDDD......",
    "......dDDDDDDDDDDd......"
  ],
  pony: [
    "........................",
    "........DDDDDDDD........",
    "......DDDDDDDDDDDD......",
    ".....DDDDDDDDDDDDDD.....",
    ".....DDDDDDDDDDDDDDDDD..",
    ".....DDDDDDDDDDDDD.DD...",
    "......DDDDDDDDDDDDDDD...",
    "......dDDDDDDDDDDd.DD..."
  ],
};
const AV_ACC = {
  cap: [
    "........................",
    ".......GGGGGGGGGG.......",
    ".....GGGGGGGGGGGGGG.....",
    "....GGGGGGGLLGGGGGGG....",
    "....GGGGGGGGGGGGGGGG....",
    "....gggggggggggggggg....",
    ".......gggggggggg......."
  ],
  capSide: [
    "........................",
    ".......GGGGGGGGGG.......",
    ".....GGGGGGGGGGGGGG.....",
    "....GGGGGGGLLGGGGGGG....",
    "....GGGGGGGGGGGGGGGG....",
    "....gggggggggggggggggg..",
    ".......ggggggggggggggg.."
  ],
  helmet: [
    "........................",
    ".......GGGGGGGGGG.......",
    ".....GGGGGGGGGGGGGG.....",
    "....GGGGGLLGGGGGGGGG....",
    "....GGGGGGGGGGGGGGGG....",
    "....gggggggggggggggg....",
    ".......gggggggggg.gg...."
  ],
  headband: [
    "........................",
    "........................",
    "........DDDDDDDD........",
    "......DDDDDDDDDDDD......",
    ".....VVVVVVVVVVVVVV.....",
    ".....VVVVVVVVVVVVVV.....",
    "......DDDDDDDDDDDD......",
    "......DDDDDDDDDDDD......"
  ],
  shades: [
    "........................"
  ],
  eyeblack: [

  ],
  none: [

  ],
};
const AV_PATCH = {
  shades: {8: ".......XXXX..XXXX.......", 9: ".......XWXXXXXXWX......."},
  eyeblack: {9: "........XX....XX........"},
  helmet: {7: "..................gg....", 8: "..................gg....", 9: "..................gg....", 10: "..................gg...."},
};

function mixHex(a, b, t) {
  const pa = String(a || '').replace('#', ''), pb = String(b || '').replace('#', '');
  if (pa.length !== 6 || pb.length !== 6) return a;
  const ch = i => Math.round(parseInt(pa.substr(i, 2), 16) * (1 - t) + parseInt(pb.substr(i, 2), 16) * t);
  return '#' + [0, 2, 4].map(i => ch(i).toString(16).padStart(2, '0')).join('');
}
function pxRuns(row) {
  const out = []; let x = 0;
  while (x < row.length) {
    const c = row[x]; if (c === '.') { x++; continue; }
    let w = 1; while (x + w < row.length && row[x + w] === c) w++;
    out.push([x, c, w]); x += w;
  }
  return out;
}
function avatarPalette(idx, team) {
  const a = AV_PALETTES[idx];
  const pal = {
    b: a.bg2, S: a.skin, s: a.skinSh, D: a.hair, d: a.hairHi, K: '#1c1917', W: '#ffffff',
    M: '#7a4234', R: '#c96b5c', U: a.jersey, u: a.jerseySh, V: a.trim, C: mixHex(a.trim, '#ffffff', 0.62),
    B: a.trim, G: a.cap, g: a.capSh, L: a.logo, A: a.acc, X: a.dark
  };
  const name = team != null ? String(team).trim() : '';
  const tc = name && TEAM_COLORS[name] ? TEAM_COLORS[name] : null;
  if (tc) {
    pal.U = tc[0]; pal.u = mixHex(tc[0], '#000000', 0.24);
    pal.V = tc[1]; pal.B = tc[1]; pal.C = mixHex(tc[1], '#ffffff', 0.55);
    pal.G = tc[0]; pal.g = tc[1]; pal.L = tc[1];
    pal.A = tc[1];
  }
  return pal;
}
function avatarSVG(i, opts) {
  const idx = resolveAvatarIdx(i);
  const a = AV_PALETTES[idx];
  const o = opts || {};
  const pal = avatarPalette(idx, o.team);
  const g = []; for (let y = 0; y < 24; y++) { g.push(new Array(24).fill('.')); }
  const decor = AV_DECOR[a.decor] || AV_DECOR.soft;
  for (let y = 0; y < 24; y++) { const r = decor[y] || ''; for (let x = 0; x < 24; x++) if (r[x] === 'b') g[y][x] = 'b'; }
  for (let y = 4; y <= 16; y++) { const r = AV_BASE[y] || ''; for (let x = 0; x < 24; x++) if (r[x] && r[x] !== '.') g[y][x] = r[x]; }
  Object.keys(AV_EARS).forEach(ys => { const y = Number(ys); const e = AV_EARS[ys]; g[y][e[0]] = 's'; g[y][e[1]] = 's'; });
  const uni = AV_UNIFORMS[a.uniform] || AV_UNIFORMS.vneck;
  for (let i2 = 0; i2 < uni.length; i2++) { const r = uni[i2]; for (let x = 0; x < 24; x++) if (r[x] !== '.') g[17 + i2][x] = r[x]; }
  const hair = AV_HAIR[a.hairStyle] || AV_HAIR.short;
  for (let y = 0; y < hair.length; y++) { const r = hair[y]; if (!r) continue; for (let x = 0; x < 24; x++) if (r[x] !== '.') g[y][x] = r[x]; }
  const ex = AV_EXPR[a.expr] || AV_EXPR.smile;
  Object.keys(ex).forEach(ys => { const y = Number(ys); const r = ex[ys]; for (let x = 0; x < 24; x++) if (r[x] !== '.') g[y][x] = r[x]; });
  const acc = AV_ACC[a.accKind];
  if (acc) for (let y = 0; y < acc.length; y++) { const r = acc[y]; if (!r) continue; for (let x = 0; x < 24; x++) if (r[x] !== '.') g[y][x] = r[x]; }
  const pt = AV_PATCH[a.accKind];
  if (pt) Object.keys(pt).forEach(ys => { const y = Number(ys); const r = pt[ys]; for (let x = 0; x < 24; x++) if (r[x] !== '.') g[y][x] = r[x]; });
  let rects = `<rect width="24" height="24" fill="${a.bg1}"/>`;
  for (let y = 0; y < 24; y++) {
    const runs = pxRuns(g[y].join(''));
    for (let k = 0; k < runs.length; k++) {
      const [x, c, w] = runs[k];
      rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${pal[c] || '#000'}"/>`;
    }
  }
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="선수 아바타 ${idx + 1}">${rects}</svg>`;
}

const LEGACY_AVATARS = ['🧢', '⚾', '🧤', '🏏', '🥎', '🎽', '👟', '🏟️', '🐯', '🦁', '🦅', '🐉'];
function resolveAvatarIdx(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return ((Math.trunc(v) % AV_COUNT) + AV_COUNT) % AV_COUNT;
  const s = String(v == null ? '' : v).trim();
  if (/^[+-]?\d+(\.\d+)?$/.test(s)) return ((Math.trunc(Number(s)) % AV_COUNT) + AV_COUNT) % AV_COUNT;
  const li = LEGACY_AVATARS.indexOf(s);
  if (li >= 0) return li % AV_COUNT;
  let h = 5381;
  for (let k = 0; k < s.length; k++) h = (((h << 5) + h) ^ s.charCodeAt(k)) >>> 0;
  return s ? (h % AV_COUNT) : 0;
}
/* v5.1 — 프로필 사진(160×160 JPEG dataURL) 헬퍼 */
const PHOTO_MAX_LEN = 140000;
function validPhoto(s) { return typeof s === 'string' && /^data:image\/(jpeg|jpg|png|webp);base64,/.test(s) && s.length <= PHOTO_MAX_LEN; }
function photoImgHTML(photo, alt) { return `<img src="${esc(photo)}" alt="${esc(alt || '프로필 사진')}" class="ph-img">`; }
function readPhotoFile(file, cb) {
  if (!file || typeof FileReader === 'undefined' || typeof document === 'undefined') { if (cb) cb(null); return; }
  try {
    const fr = new FileReader();
    fr.onload = function () {
      try {
        if (typeof Image === 'undefined') { if (cb) cb(validPhoto(fr.result) ? fr.result : null); return; }
        const img = new Image();
        img.onload = function () {
          try {
            const size = 160;
            const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
            const cx = cv.getContext && cv.getContext('2d');
            if (!cx || typeof cx.drawImage !== 'function') { if (cb) cb(null); return; }
            const w0 = img.width || size, h0 = img.height || size;
            const s = Math.min(w0, h0);
            cx.drawImage(img, (w0 - s) / 2, (h0 - s) / 2, s, s, 0, 0, size, size);
            const url = cv.toDataURL('image/jpeg', 0.82);
            if (cb) cb(validPhoto(url) ? url : null);
          } catch (e) { if (cb) cb(null); }
        };
        img.onerror = function () { if (cb) cb(null); };
        img.src = fr.result;
      } catch (e) { if (cb) cb(null); }
    };
    fr.onerror = function () { if (cb) cb(null); };
    fr.readAsDataURL(file);
  } catch (e) { if (cb) cb(null); }
}
function handlePhotoFile(file) {
  if (!file) return;
  if (file.size && file.size > 12 * 1024 * 1024) { toast('12MB 이하 사진을 골라 주세요.'); return; }
  readPhotoFile(file, function (url) {
    if (!url) { toast('사진을 읽지 못했어요. 다른 사진을 골라 주세요.'); return; }
    if (typeof cd !== 'undefined' && cd && document.body.dataset.screen === 'create') { cd.photo = url; renderCreate(); toast('프로필 사진을 설정했어요.'); }
    else if (state) { state.p.photo = url; save(); renderGame(); toast('프로필 사진을 변경했어요.'); }
  });
}
function avatarHTML(p, opts) {
  if (p && validPhoto(p.photo)) return photoImgHTML(p.photo, p.name);
  return avatarSVG(p && p.avatarIdx != null ? p.avatarIdx : (p ? p.name : 0), Object.assign({ team: p ? p.team : '' }, opts || {}));
}
/* v5.1 — 커스텀 하단 시트 피커 (네이티브 <select> 대체) */
let pickerState = null;
function openPickerSheet(cfg) {
  const opts = cfg.options || [];
  pickerState = { options: opts, onPick: cfg.onPick || null };
  const body = `<div class="picker-list ${cfg.cols ? 'grid' : ''}" style="${cfg.cols ? '--cols:' + cfg.cols : ''}">` +
    opts.map((o, i) => `<button type="button" class="picker-opt ${String(o.v) === String(cfg.value) ? 'selected' : ''}" data-pickeropt="${i}"><b>${esc(o.l)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ''}<span class="pk-check" aria-hidden="true">✓</span></button>`).join('') +
    (cfg.custom ? `<button type="button" class="picker-opt picker-custom-opt" data-pickercustom="1"><b>✏️ 직접 입력</b><small>학교 이름을 직접 적어요</small></button>` : '') +
    `</div>`;
  openSheet({ title: cfg.title || '선택', desc: cfg.desc || '', body, hideOk: true, cancelText: '닫기' });
}
function applyPickerIdx(i) {
  const ps = pickerState; if (!ps) return;
  const o = ps.options[i]; if (!o) return;
  pickerState = null;
  closeSheet();
  if (typeof ps.onPick === 'function') ps.onPick(o.v, o);
}

const RAND_NAMES = ['김슬램', '박홈런', '이볼트', '최에이스', '정미러', '한태풍', '오타니2세', '전설준비생', '강견', '윤슬러'];
const START_LEAGUES = [
  { id: 'kr', name: '대한민국 · KBO 고교', school: SCHOOL_DEFAULT.kr, desc: '전국 고교 대회 → KBO 신인 드래프트' },
  { id: 'us', name: '미국 · MLB 유망주', school: SCHOOL_DEFAULT.us, desc: '미국 아카데미 → MLB 국제 계약' }
];
function genCandidate(pos) {
  const two = pos === 'two';
  const archs = pos === 'pitcher' ? PIT_ARCH : BAT_ARCH;
  const arch = pick(archs);
  const base = two ? 47 : 45;
  const target = two ? 47 * 6 : 45 * 6;
  const mk = (keys, mods) => {
    const o = {};
    keys.forEach(k => { o[k] = Math.round(base + (mods[k] || 0) + nz(2)); });
    let diff = target - keys.reduce((s, k) => s + o[k], 0);
    let guard = 0;
    while (diff !== 0 && guard++ < 200) {
      const k = pick(keys);
      if (diff > 0 && o[k] < 60) { o[k]++; diff--; }
      else if (diff < 0 && o[k] > 30) { o[k]--; diff++; }
    }
    return o;
  };
  const batMods = two ? BAT_ARCH[0].mod : arch.mod;
  const pitMods = two ? PIT_ARCH[0].mod : arch.mod;
  const bat = mk(BAT_KEYS, batMods);
  const pit = mk(PIT_KEYS, pitMods);
  const holder = { position: pos, bat, pit };
  const ovr = calcOvr(holder);
  const potential = rnd(76, 95);
  const potGrade = potential >= 92 ? 'S' : potential >= 86 ? 'A' : potential >= 80 ? 'B' : 'C';
  const traitKey = pick(['early', 'normal', 'normal', 'late', 'steady']);
  return { arch, bat, pit, ovr, potential, potGrade, trait: traitKey };
}
function startCreate(slotIdx) {
  slot = slotIdx == null ? 0 : slotIdx;
  cd = {
    step: 0, avatar: rnd(0, AV_COUNT - 1), photo: null, name: '', number: 7, nation: '대한민국', hand: '우투우타',
    position: 'batter', role: BAT_POSITIONS[0], height: 180, weight: 75, startLeague: 'kr', school: SCHOOL_DEFAULT.kr,
    style: 'balanced', candidates: [], candIdx: 0, focus: [], slot: slot
  };
  rollCandidates();
  renderCreate();
  showScreen('create');
}
function rollCandidates() {
  cd.candidates = [genCandidate(cd.position), genCandidate(cd.position), genCandidate(cd.position)];
  cd.candIdx = 0;
  cd.focus = [];
}
function rolesFor(pos) { return pos === 'pitcher' ? PIT_ROLES : pos === 'two' ? ['투타겸업'] : BAT_POSITIONS; }
function stepAvatar() {
  const c = cd;
  const avs = Array.from({ length: AV_COUNT }, (_, i) => `<button class="av ${i === c.avatar ? 'selected' : ''}" data-avpick="${i}" aria-label="아바타 ${i + 1}">${avatarSVG(i, { team: c.school })}</button>`).join('');
  const preview = c.photo ? photoImgHTML(c.photo, c.name) : avatarSVG(c.avatar, { team: c.school });
  const typeTxt = c.position === 'pitcher' ? '투수' : c.position === 'two' ? '투타겸업' : '야수';
  return `<div class="subdate">고1, 16세에서 시작해요</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 1/4 · 아바타</div><h1>선수의 모습을<br>골라 주세요</h1></div>
  <div class="panel">
    <div class="avpreview"><div class="bigav ${c.photo ? 'has-photo' : ''}">${preview}</div><div><b>내 선수의 모습</b><div class="muted">등번호 ${c.number}번 · ${c.hand} · ${typeTxt}</div></div></div>
    <div class="avgrid">${avs}</div>
    <div class="photoline">
      <label class="uploadbtn"><input type="file" accept="image/*" id="cdPhotoInput" class="hidden">📷 내 사진으로 프로필 만들기</label>
      ${c.photo ? `<button type="button" class="chipbtn" data-cdphotoreset="1">기본 아바타로 되돌리기</button>` : ''}
    </div>
    <p class="muted" style="margin:8px 2px 0">사진은 기기 안에서 160×160으로 자동 압축돼 이 브라우저에만 저장돼요.</p>
  </div>`;
}
const TYPE_DESC = {
  batter: ['타격과 수비로 주전 경쟁', '포지션: 유격수 · 중견수 · 포수 · 내야/외야'],
  pitcher: ['선발 · 중간 · 마무리', '역할: 선발투수 · 중간계투 · 마무리투수'],
  two: ['타석과 마운드를 모두 책임지는 이도류', '투타겸업 — 타격 능력치와 투수 능력치를 함께 키워요']
};
function stepInfo() {
  const c = cd;
  const types = [['batter', '야수'], ['pitcher', '투수'], ['two', '투타겸업']]
    .map(([v, l]) => `<button type="button" class="typebtn ${c.position === v ? 'on' : ''}" data-cdpick="position" data-cdv="${v}" aria-pressed="${c.position === v}">${l}</button>`).join('');
  const hands = ['우투우타', '우투좌타', '좌투좌타', '좌투우타'].map(h => `<button type="button" data-cdseg="hand" data-v="${h}" class="${c.hand === h ? 'on' : ''}">${h}</button>`).join('');
  const leagueName = (START_LEAGUES.find(l => l.id === c.startLeague) || START_LEAGUES[0]).name;
  const td = TYPE_DESC[c.position] || TYPE_DESC.batter;
  return `<div class="subdate">고1, 16세에서 시작해요</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 2/4 · 기본 정보</div><h1>어떤 선수로<br>살아볼까요?</h1></div>
  <div class="panel">
    <div class="typerow"><span class="rl">선수 유형</span><div class="typseg" role="group" aria-label="선수 유형">${types}</div></div>
    <div class="typedesc"><b>${esc(td[0])}</b><span>${esc(td[1])}</span></div>
    <div class="namegrid">
      <div class="namecard"><label for="playerName">이름</label><input id="playerName" maxlength="12" value="${esc(c.name)}" placeholder="이름 또는 닉네임" autocomplete="off"></div>
      <div class="namecard"><label for="cdNumber">등번호</label><input id="cdNumber" type="number" min="0" max="99" value="${c.number}" inputmode="numeric"></div>
    </div>
    <button type="button" class="rowfield rowbtn" data-cdpickfield="role"><span class="rl">${c.position === 'two' ? '역할' : '포지션'}</span><span class="rowval">${esc(c.role)} <i class="chev">›</i></span></button>
    <div class="rowfield"><span class="rl">투타</span><div class="seg">${hands}</div></div>
    <div class="rowfield"><span class="rl">키 · 몸무게</span><span class="phys">
      <button type="button" class="chipbtn" data-cdpickfield="height">${c.height} cm</button><span class="physdot">·</span><button type="button" class="chipbtn" data-cdpickfield="weight">${c.weight} kg</button></span></div>
    <button type="button" class="rowfield rowbtn" data-cdpickfield="nation"><span class="rl">국적</span><span class="rowval">${esc(c.nation)} <i class="chev">›</i></span></button>
    <button type="button" class="rowfield rowbtn" data-cdpickfield="league"><span class="rl">시작 리그</span><span class="rowval">${esc(leagueName)} <i class="chev">›</i></span></button>
    <button type="button" class="rowfield rowbtn" data-cdpickfield="school"><span class="rl">출신 학교</span><span class="rowval"><span class="schoolchip">🏫</span> ${esc(c.school)} <i class="chev">›</i></span></button>
  </div>`;
}
function openCreatePicker(field) {
  if (!cd) return;
  const c = cd;
  if (field === 'role') {
    openPickerSheet({ title: c.position === 'two' ? '역할' : '포지션', desc: c.position === 'two' ? '투타겸업은 타석과 마운드를 모두 책임져요.' : '주 포지션을 골라 주세요.', options: rolesFor(c.position).map(r => ({ v: r, l: r })), value: c.role, onPick: v => { cd.role = v; renderCreate(); } });
  } else if (field === 'height') {
    const opts = []; for (let h = 165; h <= 195; h++) opts.push({ v: h, l: h + ' cm' });
    openPickerSheet({ title: '키', desc: '165 ~ 195 cm', options: opts, value: c.height, cols: 5, onPick: v => { cd.height = Number(v); renderCreate(); } });
  } else if (field === 'weight') {
    const opts = []; for (let w = 60; w <= 100; w++) opts.push({ v: w, l: w + ' kg' });
    openPickerSheet({ title: '몸무게', desc: '60 ~ 100 kg', options: opts, value: c.weight, cols: 5, onPick: v => { cd.weight = Number(v); renderCreate(); } });
  } else if (field === 'nation') {
    openPickerSheet({ title: '국적', options: NATIONS.map(n => ({ v: n, l: n })), value: c.nation, onPick: v => { cd.nation = v; renderCreate(); } });
  } else if (field === 'league') {
    openPickerSheet({ title: '시작 리그', desc: '어느 무대에서 커리어를 시작할까요?', options: START_LEAGUES.map(l => ({ v: l.id, l: l.name, s: l.desc })), value: c.startLeague, onPick: v => { cd.startLeague = v; const sl = START_LEAGUES.find(x => x.id === v) || START_LEAGUES[0]; cd.school = sl.school; if (v === 'us') cd.nation = '미국'; renderCreate(); } });
  } else if (field === 'school') {
    const list = c.startLeague === 'us' ? US_SCHOOLS : KR_SCHOOLS;
    openPickerSheet({ title: '출신 학교', desc: c.startLeague === 'us' ? '미국 아카데미 · 고교' : '한국 고교 야구 명문', options: list.map(s => ({ v: s, l: s })), value: c.school, custom: true, onPick: v => { cd.school = v; renderCreate(); } });
  } else if (field === 'style') {
    openPickerSheet({ title: '성장 성향', desc: '능력치가 자라는 방향이 달라져요.', options: STYLES.map(s => ({ v: s.id, l: s.name, s: s.desc })), value: c.style, onPick: v => { cd.style = v; renderCreate(); } });
  } else if (field === 'slot') {
    openPickerSheet({ title: '저장 슬롯', desc: '커리어를 저장할 슬롯을 골라 주세요.', options: [0, 1, 2].map(i => ({ v: i, l: '커리어 슬롯 ' + (i + 1), s: slots[i] ? '기존 커리어 덮어씀' : '비어 있음' })), value: c.slot, onPick: v => { cd.slot = Number(v); renderCreate(); } });
  }
}
function openCustomSchoolSheet() {
  openSheet({
    title: '출신 학교 직접 입력', desc: '학교 이름을 직접 적어 주세요. (최대 16자)',
    body: `<div class="field picker-custom"><label for="pickCustomInput">학교 이름</label><input id="pickCustomInput" maxlength="16" value="" placeholder="예: 우리고등학교" autocomplete="off"></div>`,
    cancelText: '닫기', okText: '적용',
    onOk: () => {
      const el = $('pickCustomInput');
      const v = String(el && el.value || '').trim().slice(0, 16);
      if (!v) { toast('학교 이름을 입력해 주세요.'); return; }
      if (cd) { cd.school = v; renderCreate(); }
    }
  });
  const inp = $('pickCustomInput');
  if (inp && typeof setTimeout === 'function') setTimeout(() => { try { inp.focus(); } catch (e) {} }, 50);
}
function stepCandidates() {
  const c = cd, cand = c.candidates[c.candIdx];
  const keys = c.position === 'pitcher' ? PIT_KEYS : c.position === 'batter' ? BAT_KEYS : BAT_KEYS.concat(PIT_KEYS);
  const candHTML = c.candidates.map((x, i) => {
    const bars = keys.map(k => `<div class="minibar"><span>${SKILL[k]}</span><div class="bar"><i style="width:${getStat(x, k)}%"></i></div><strong>${getStat(x, k)}</strong></div>`).join('');
    return `<button class="cand ${i === c.candIdx ? 'selected' : ''}" data-cdcand="${i}">
      <div class="candtop"><b>${x.arch.name}</b><span class="ovr">${x.ovr}</span></div>
      <span class="arche">${esc(x.arch.tag)}</span>
      <div class="potline">성장 유형 <b>${GROWTH_TRAITS[x.trait].name}</b></div>
      <div class="minibars">${bars}</div>
    </button>`;
  }).join('');
  return `<div class="subdate">${esc(c.name || '내 선수')} · ${c.position === 'pitcher' ? '투수' : c.position === 'two' ? '투타겸업' : c.role}</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 3/4 · 능력치 후보</div><h1>플레이 스타일을<br>골라 주세요</h1><p>세 후보 모두 능력치 합이 270, 오버롤 45 안팎이에요. 분포만 달라요.</p></div>
  <div class="panel">
    <div class="panelhead"><h2>신인 후보 3인</h2><button class="dark tiny" data-action="reroll">🔄 다른 후보 보기</button></div>
    <p class="muted">지금 보는 후보: <b>${cand.arch.name}</b> (${esc(cand.arch.tag)}) — ${GROWTH_TRAITS[cand.trait].desc}</p>
    <div class="candidates">${candHTML}</div>
  </div>`;
}

function stepFocus() {
  const c = cd, cand = c.candidates[c.candIdx];
  const focusKeys = c.position === 'batter' ? BAT_KEYS : c.position === 'pitcher' ? PIT_KEYS : BAT_KEYS.concat(PIT_KEYS);
  const rows = focusKeys.map(k => {
    const on = c.focus.includes(k);
    return `<button type="button" class="focusrow ${on ? 'selected' : ''}" data-cdfocus="${k}" aria-pressed="${on}"><span class="fr-name">${SKILL[k]}</span><span class="fr-val">${getStat(cand, k)}</span><span class="fr-check" aria-hidden="true">✓</span></button>`;
  }).join('');
  const styleName = (STYLES.find(s => s.id === c.style) || STYLES[0]).name;
  const styleDesc = (STYLES.find(s => s.id === c.style) || STYLES[0]).desc;
  return `<div class="subdate">${esc(c.name || '내 선수')} · ${c.position === 'pitcher' ? '투수' : c.position === 'two' ? '투타겸업' : c.role}</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 4/4 · 집중 육성</div><h1>집중해서 키울 능력치를<br>골라 주세요</h1><p>최대 2개까지 고를 수 있어요. 고른 능력치는 훈련과 시즌 성장에서 큰 폭으로 자라고, 커리어 중 전환점에서 바꿀 수 있어요.</p></div>
  <div class="panel">
    <div class="focuslist">${rows}</div>
  </div>
  <div class="panel">
    <button type="button" class="rowfield rowbtn" data-cdpickfield="style"><span class="rl">성장 성향</span><span class="rowval">${esc(styleName)} <i class="chev">›</i></span></button>
    <p class="muted" style="margin:2px 0 8px">${esc(styleDesc)}</p>
    <button type="button" class="rowfield rowbtn" data-cdpickfield="slot"><span class="rl">저장 슬롯</span><span class="rowval">커리어 슬롯 ${c.slot + 1}${slots[c.slot] ? ' · 기존 커리어 덮어씀' : ''} <i class="chev">›</i></span></button>
    <div class="rowfield"><span class="rl">오버롤</span><span class="rowval">${cand.ovr}</span></div>
  </div>
  <p class="muted center">※ 학교·구단·대회는 게임 내 가상 설정이며 실제 구단의 공식 기록·계약과 다릅니다.</p>`;
}
function renderCreate() {
  if (!cd) return;
  document.body.dataset.screen = 'create';
  const c = cd;
  const dots = [0, 1, 2, 3].map(i => `<i class="${i <= c.step ? 'on' : ''}"></i>`).join('');
  const topbar = `<div class="topbar-create"><button class="backbtn" data-cdback aria-label="뒤로">←</button><div class="dots" aria-label="단계 ${c.step + 1}/4">${dots}</div><button class="randbtn" data-cdrand>랜덤</button></div>`;
  let body;
  if (c.step === 0) body = stepAvatar();
  else if (c.step === 1) body = stepInfo();
  else if (c.step === 2) body = stepCandidates();
  else body = stepFocus();
  const cta = c.step === 0 ? '이 아바타로 할게요' : c.step === 1 ? '다음' : c.step === 2 ? '이 스타일로 할게요' : '선수 만들기 ⚾';
  $('createRoot').innerHTML = topbar + body + `<div class="cta-dock"><div class="cta-dock-inner"><button data-cdnext>${cta}</button></div></div>`;
  scrollTopSoon();
}
function syncCreateFields() {
  if (!cd) return;
  const v = id => { const el = $(id); return el ? el.value : null; };
  if (v('playerName') != null) cd.name = v('playerName');
  if (v('cdNumber') != null) cd.number = clamp(parseInt(v('cdNumber'), 10) || 0, 0, 99);
}
function cdNext() {
  syncCreateFields();
  if (!cd) return;
  if (cd.step === 1 && !String(cd.name || '').trim()) { toast('선수 이름을 입력해 주세요.'); const el = $('playerName'); if (el) el.focus(); return; }
  if (cd.step < 3) { cd.step++; renderCreate(); return; }
  doCreate();
}
function cdBack() {
  syncCreateFields();
  if (!cd) return;
  if (cd.step > 0) { cd.step--; renderCreate(); return; }
  cd = null; document.body.dataset.screen = 'home'; showScreen('home'); renderHomeSlots();
}
function cdRandom() {
  syncCreateFields();
  if (!cd) return;
  cd.avatar = rnd(0, AV_COUNT - 1);
  cd.photo = null;
  cd.name = pick(RAND_NAMES);
  cd.number = rnd(1, 99);
  cd.hand = pick(['우투우타', '우투좌타', '좌투좌타', '좌투우타']);
  cd.height = rnd(33, 39) * 5;
  cd.weight = rnd(13, 19) * 5;
  cd.style = pick(STYLES).id;
  cd.nation = pick(NATIONS);
  cd.school = cd.startLeague === 'us' ? pick(US_SCHOOLS) : pick(KR_SCHOOLS);
  if (cd.step === 2) { rollCandidates(); cd.candIdx = rnd(0, 2); }
  if (cd.step === 3) { const keys = cd.position === 'batter' ? BAT_KEYS : cd.position === 'pitcher' ? PIT_KEYS : BAT_KEYS.concat(PIT_KEYS); cd.focus = shuffle(keys).slice(0, 2); }
  renderCreate();
  toast('랜덤으로 채웠어요!');
}
function doCreate() {
  syncCreateFields();
  if (!cd) return;
  const name = String(cd.name || '').trim();
  if (!name) { toast('선수 이름을 입력해 주세요.'); cd.step = 1; renderCreate(); return; }
  if (cd.focus.length === 0) { toast('집중 육성 능력치를 1~2개 골라 주세요.'); return; }
  slot = cd.slot;
  if (slots[slot]) {
    confirmSheet('기존 커리어 덮어쓰기', '선택한 슬롯의 기존 커리어를 새 선수로 덮어쓸까요?', {
      cancelText: '취소', okText: '확인', onOk: () => finishCreate()
    });
    return;
  }
  finishCreate();
}
function finishCreate() {
  if (!cd) return;
  const name = String(cd.name || '').trim();
  slot = cd.slot;
  const cand = cd.candidates[cd.candIdx];
  const p = makePlayer({
    name, nation: cd.nation, hand: cd.hand, position: cd.position, role: cd.role, style: cd.style, arch: cand.arch.name,
    bat: { ...cand.bat }, pit: { ...cand.pit }, potential: cand.potential, trait: { growth: cand.trait }
  });
  p.number = cd.number; p.avatarIdx = cd.avatar; p.height = cd.height; p.weight = cd.weight;
  p.photo = validPhoto(cd.photo) ? cd.photo : null;
  p.team = cd.school; p.startLeague = cd.startLeague; p.school = cd.school;
  p.overall = calcOvr(p); p.peakOvr = p.overall;
  p.lastDiffs = {}; p.lastDeltaOvr = 0;
  state = { p, focus: cd.focus.slice(0, 2), pending: null, ctx: null, result: null, version: 3, lastEventId: null };
  state.admin = !!adminDefault;
  state.god = { season: false, always: false, noAging: false, injuryImmune: false, teamStr: {} };
  news(`${p.team} 야구부에 입단했다. 등번호 ${p.number}번, 벤치 끝자리에서 시작이다.`, 'news');
  story(`${p.year}년, ${p.team}에 입학했다. 등번호 ${p.number}번, 오버롤 ${p.overall}의 16세.`);
  cd = null; decisionOpen = false; navKey = 'home';
  document.body.dataset.screen = 'game';
  save(); renderGame(); showScreen('game');
  toast('새로운 야구 인생이 시작됐습니다! ⚾');
}

/* ================= simulation ================= */
function simBat(p, cfg, share) {
  const b = p.bat;
  const m = cfg.mods || {};   // v5.1 — 시즌 중 선택/결승 승부처 보정
  const gp = Math.round(cfg.games * share);
  if (gp < 2) return null;
  const pa = Math.round(gp * (4.15 + nz(0.2)));
  const ab = Math.max(1, Math.round(pa * 0.895));
  const t = nz(1);
  let avg = cfg.baseAvg + (b.contact - cfg.par) * 0.0023 + t * 0.028 + (m.batAvg || 0);
  avg = clamp(avg, 0.120, 0.450);
  let hrRate = clamp(0.012 + (b.power - cfg.par) * 0.0017 + t * 0.008 + (m.hrRate || 0), 0.002, 0.12) * (m.hrMul || 1);
  hrRate = clamp(hrRate, 0.002, 0.14);
  const hits = Math.round(ab * avg);
  let hr = Math.min(hits, Math.round(ab * hrRate));
  const iso = clamp(0.085 + (b.power - cfg.par) * 0.0043 + t * 0.04, 0.02, 0.36);
  const slg = clamp(avg + iso, avg, 0.850);
  const bbRate = clamp(0.075 + (b.eye - cfg.par) * 0.0017 + t * 0.012 + (m.bbRate || 0), 0.025, 0.24);
  const bb = Math.round(ab * bbRate / (1 - bbRate));
  const hbp = Math.round(pa * 0.009), sf = Math.round(pa * 0.008);
  const obp = clamp((hits + bb + hbp) / (ab + bb + hbp + sf), 0.20, 0.60);
  const rbi = Math.max(hr, Math.round(hits * 0.36 + hr * 1.05 + nz(4) + (m.rbi || 0)));
  const runs = Math.max(0, Math.round(hits * 0.48 + hr * 0.75 + bb * 0.35 + (b.speed - 50) * 0.12));
  const sbRate = clamp((b.speed - 50) * 0.0022, 0, 0.09);
  const sb = Math.max(0, Math.round(pa * sbRate * (0.6 + Math.random() * 0.8)) + (m.sb || 0));
  return { gp, pa, ab, h: hits, hr, rbi, r: runs, sb, bb, avg, obp, slg, ops: obp + slg };
}
function simPit(p, cfg, share) {
  const q = p.pit;
  const m = cfg.mods || {};   // v5.1 — 시즌 중 선택/결승 승부처 보정
  const skill = q.velo * .22 + q.control * .25 + q.break * .20 + q.command * .18 + q.movement * .10 + q.stamina * .05;
  const t = nz(1), role = pitRole(p);
  let g = 0, gs = 0, ip = 0, sv = 0;
  if (role === 'SP') {
    gs = Math.round((cfg.games / 5) * share * (0.88 + Math.random() * 0.2));
    g = gs; ip = g * clamp(5.0 + (q.stamina - cfg.par) * 0.035, 3.2, 7.0);
  } else if (role === 'RP') {
    g = Math.round(cfg.games * 0.5 * share);
    ip = g * clamp(1.0 + (q.stamina - cfg.par) * 0.004, 0.7, 1.5);
  } else {
    g = Math.round(cfg.games * 0.45 * share);
    ip = g * 1.05;
  }
  if (g < 2) return null;
  const era = clamp(cfg.baseEra + (cfg.par - skill) * 0.058 + t * 0.55 + (m.pitEra || 0), 0.55, 10.5);
  const whip = clamp(1.28 - (q.control - cfg.par) * 0.0068 - (q.command - cfg.par) * 0.0025 + t * 0.09 + (m.whip || 0), 0.65, 2.2);
  const k9 = clamp(6.3 + (q.velo - cfg.par) * 0.08 + (q.break - cfg.par) * 0.055 + t * 0.8, 3.0, 15.0) * (m.k9Mul || 1);
  const so = Math.round(ip * k9 / 9);
  let w = 0, l = 0;
  if (role === 'SP') {
    const dec = Math.round(gs * 0.7);
    const wp = clamp(0.5 + (cfg.teamStr - 0.5) * 1.0 + (cfg.baseEra - era) * 0.07 + (m.wpBonus || 0), 0.2, 0.92);
    w = Math.round(dec * wp); l = Math.max(0, dec - w);
  } else { w = Math.round(g * 0.07); l = Math.round(g * 0.05); }
  if (role === 'CP') sv = Math.round(g * 0.7 * clamp(0.6 + (skill - cfg.par) * 0.008 + (cfg.teamStr - 0.5) * 0.5 + (m.svBonus || 0), 0.25, 0.95));
  else if (role === 'RP') sv = Math.round(g * 0.05);
  if (m.pitW) w = Math.max(0, w + Math.round(m.pitW));
  if (m.sv) sv = Math.max(0, sv + Math.round(m.sv));
  const er = Math.round(era * ip / 9);
  return { g, gs, ip: Math.round(ip), so, w, l, sv, era, whip, k9, er, skill };
}
function perfOf(b, q) {
  let v = 0.45;
  if (b) v = clamp((b.ops - 0.55) / 0.55, 0, 1);
  if (q) { const pq = clamp((5.6 - q.era) / 5.2, 0, 1); v = b ? (v + pq) / 2 : pq; }
  return clamp(v, 0, 1);
}
function simTeam(p, cfg, share, perf) {
  const m = cfg.mods || {};
  const contrib = (p.overall - cfg.par) * 0.0016 * share + (perf - 0.5) * 0.03 + (m.teamWp || 0);
  const wpct = clamp(0.5 + (cfg.teamStr - 0.5) + contrib + nz(0.05), 0.18, 0.82);
  const wins = Math.round(cfg.games * wpct);
  const playoff = wpct >= 0.535;
  let champ = false;
  if (playoff) champ = chance(clamp(0.16 + (cfg.teamStr - 0.5) * 1.4 + (p.overall - cfg.par) * 0.006 * share + (m.seriesBonus || 0), 0.05, 0.55));
  return { wins, losses: cfg.games - wins, wpct, playoff, champ };
}

function evaluateAwards(p, cfg, b, q, team, clutchMod) {
  const out = [];
  const add = (n, icon, mega) => { out.push({ n, icon: icon || '🏅', mega: !!mega }); p.totals.awards++; };
  const isMLB = cfg.key === 'MLB';
  const L = {
    avg: isMLB ? 0.326 + rnd(0, 30) / 1000 : 0.338 + rnd(0, 32) / 1000,
    hr: isMLB ? rnd(34, 52) : rnd(30, 46),
    rbi: isMLB ? rnd(100, 135) : rnd(95, 128),
    sb: rnd(24, 52),
    era: isMLB ? 2.15 + rnd(0, 45) / 100 : 2.25 + rnd(0, 55) / 100,
    w: isMLB ? rnd(15, 21) : rnd(15, 19),
    so: isMLB ? rnd(175, 245) : rnd(150, 215),
    sv: rnd(26, 42)
  };
  const qualsBat = b && b.ab >= 250;
  const qualsPit = q && q.ip >= 80;
  let bestVal = -99, bestKind = null;

  if (b && b.gp >= cfg.games * 0.5) {
    if (qualsBat && b.avg >= L.avg) add('타격왕', '🪶');
    if (b.hr >= L.hr) add('홈런왕', '💥');
    if (b.rbi >= L.rbi) add('타점왕', '🧾');
    if (b.sb >= L.sb) add('도루왕', '💨');
    const ggLine = isMLB ? (b.avg >= 0.285 && b.hr >= 20) : (b.avg >= 0.295 && b.hr >= 15);
    if (ggLine && b.gp >= cfg.games * 0.6 && chance(0.75)) add(isMLB ? '실버슬러거' : '골든글러브', '🧤');
    if (b.ops >= 0.860) {
      const v = (b.ops - 0.720) * 120 + (b.hr - 15) * 0.9 + (b.rbi - 50) * 0.28 + b.sb * 0.15 + (b.gp / cfg.games) * 12 + (team.champ ? 7 : 0) + (clutchMod || 0) * 3 + ((cfg.mods && cfg.mods.mvpBonus) || 0);
      if (v > bestVal) { bestVal = v; bestKind = 'B'; }
    }
  }
  if (q && q.g >= 8) {
    if (qualsPit && q.era <= L.era) add('평균자책점왕', '📉');
    if (q.w >= L.w) add('다승왕', '🅦');
    if (q.so >= L.so && q.ip >= 90) add('탈삼진왕', '🔥');
    if (q.sv >= L.sv) add('세이브왕', '🔒');
    if (q.era <= 3.30 && q.ip >= 110 && chance(0.7)) add(isMLB ? '실버슬러거' : '골든글러브', '🧤');
    if (q.era <= 4.30 || q.sv >= 20) {
      const v = (4.60 - q.era) * 30 + q.so * 0.16 + q.w * 1.6 - q.l * 0.4 + q.sv * 0.9 + (q.ip >= 120 ? 8 : 0) + (team.champ ? 7 : 0) + (clutchMod || 0) * 3 + ((cfg.mods && cfg.mods.mvpBonus) || 0);
      if (v > bestVal) { bestVal = v; bestKind = 'P'; }
    }
  }
  if (bestKind) {
    const rival = 58 + rnd(0, 46);
    if (bestVal >= rival) {
      if (bestKind === 'P') add(isMLB ? '사이영상' : '최동원상', '🏆');
      if (bestVal >= rival + 8) add('리그 MVP', '👑');
      if (bestVal >= rival + 24 && (team.champ || team.wpct >= 0.58) && chance(0.6)) { add('만장일치 MVP', '👑', true); p.totals.ballon++; }
      if (chance(0.55)) add('올스타 선정', '⭐');
    } else if (bestVal >= rival - 10) add('올스타 선정', '⭐');
    out.mvpVal = Math.round(bestVal); out.rival = rival;
  }
  if (p.rookieFlag && p.age <= 25) {
    const ok = bestKind ? bestVal >= 46 : false;
    if (ok && chance(0.7)) add('신인왕', '🌱');
  }
  return out;
}

function applyGrowth(p, cfg, share, perf) {
  const before = p.overall;
  const diffs = {};
  const keys = relevantKeys(p);
  const g = p.trait.growth;
  let ageMult;
  if (p.age <= 18) ageMult = 1.3;
  else if (p.age <= 22) ageMult = 1.1;
  else if (p.age <= 26) ageMult = (g === 'late' ? 1.3 : 1.0);
  else if (p.age <= 30) ageMult = (g === 'late' ? 1.25 : 0.55);
  else if (p.age <= 33) ageMult = 0.25;
  else ageMult = 0;
  if (g === 'early' && p.age <= 21) ageMult *= 1.2;
  if (g === 'early' && p.age >= 24) ageMult *= 0.7;
  const gap = Math.max(0, p.potential - before);
  let pts = Math.round((1.2 + gap * 0.11) * ageMult * (0.55 + share * 0.7) * (0.85 + perf * 0.35));
  pts = clamp(pts + Math.round((cfg.mods && cfg.mods.growth) || 0), 0, 8);
  for (let i = 0; i < pts; i++) {
    const key = weightedPick(keys, k => 1 + (state.focus.includes(k) ? 1.4 : 0) + (p.potential - getStat(p, k)) * 0.012);
    addStat(p, key, 1 + (chance(0.15) ? 1 : 0), diffs);
  }
  if (p.age >= 31 && !(state.god && state.god.noAging)) {
    const dc = clamp((p.age - 29) * 0.11 * (g === 'steady' ? 0.55 : 1), 0, 0.85);
    if (chance(dc)) addStat(p, pick(keys), -1, diffs);
  }
  const after = calcOvr(p);
  p.peakOvr = Math.max(p.peakOvr, after);
  p.overall = after;
  return { before, after, diffs, pts };
}

/* ================= championship series (co-written with ChatGPT, reviewed & tuned) ================= */
const SERIES_HEROES = {
  bat: {
    win: [
      '결정적인 적시타! 승리의 주인공은 바로 당신이다.',
      '극적인 장타! 관중석이 들썩였다.',
      '마지막 타석에서 해결사 본능을 보여줬다.',
      '9회말 2사 만루 — 끝내기 적시타가 터졌다!',
      '상대 마무리를 무너뜨린 한 방!',
      '담장을 넘어가는 투런포! 경기 흐름을 바꿨다.',
      '우중간을 가르는 2루타! 주자가 홈을 밟았다.',
      '3루 도루 성공! 상대 배터리를 완전히 흔들었다.',
      '스퀴즈 번트 성공! 몸을 던진 플레이가 결승점을 불러왔다.',
      '초구를 통타한 좌월 솔로포! 스코어보드가 바뀐다.'
    ],
    lose: [
      '아쉬운 한 방. 다음 경기에서 반격을 노린다.',
      '끝까지 추격했지만 승부를 뒤집지 못했다.',
      '타구가 유격수 정면으로 향했다.',
      '풀카운트 승부 끝에 헛스윙 삼진.',
      '병살타… 흐름이 끊겼다.',
      '파울성 타구가 1루수 글러브에 들어갔다.',
      '우익수에게 미끄러지는 호수비를 당했다.',
      '대타로 교체됐다. 벤치에서 아쉽게 지켜봤다.',
      '주루 도중 견제 아웃. 흐름을 끊겼다.',
      '경계인 3루 주자를 불러들이는 땅볼 아웃.'
    ]
  },
  pit: {
    win: [
      '위기에서 삼진을 잡아내며 승리를 지켰다!',
      '마운드를 지배한 완벽한 투구였다.',
      '마지막 아웃카운트까지 집중력을 잃지 않았다.',
      '9회 2사 만루에서 바깥쪽 변화구로 헛스윙 삼진!',
      '최고 구속 직구로 헛스윙! 경기 종료!',
      '유격수 병살 유도로 이닝을 정리했다!',
      '낮게 떨어지는 변화구 — 땅볼 아웃!',
      '7회 1사 만루에서 삼진 두 개로 위기를 탈출했다!',
      '오프스피드 피치가 배트를 헛돌게 했다!',
      '커브가 스트라이크존을 가르며 3루 주자를 묶었다!'
    ],
    lose: [
      '아쉬운 한 점. 다음 등판에서 되돌려주겠다.',
      '상대 방망이에 살짝 걸렸다.',
      '제구가 흔들리며 밀어내기 볼넷을 내줬다.',
      '볼넷으로 흐름을 내준 뒤 아쉽게 실점.',
      '중전 적시타를 맞으며 무너졌다.',
      '높은 공이 통타당해 장타를 허용했다.',
      '도루를 허용한 뒤 후속 적시타로 한 점을 내줬다.',
      '변화구가 가운데로 몰리며 희생플라이를 내줬다.',
      '수비 실책이 겹치며 흐름이 넘어갔다.',
      '투구 수가 늘며 제구가 급격히 흔들렸다.'
    ]
  }
};
function simulateSeries(teamStrength, opponentStrength, myOverall, isBatter, forceWin, opts) {
  const cl = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
  const o = opts || {};   // v5.1 — 결승 승부처 선택 보정 { winBonus, mvpBonus }
  let myWins = 0, oppWins = 0;
  const games = [];
  const strengthDiff = teamStrength - opponentStrength; // 0.43 ~ 0.61
  const playerBonus = (myOverall - 66) * 0.004;
  const myWinChance = cl(0.5 + strengthDiff * 2.4 + playerBonus + (o.winBonus || 0), 0.15, 0.9);
  const runs = () => { let r = 0; for (let i = 0; i < 9; i++) if (Math.random() < 0.36) r++; return Math.min(r, 11); };
  // per-series shuffled bags: each highlight line is used at most once in a series
  const src = SERIES_HEROES[isBatter ? 'bat' : 'pit'];
  const bags = { win: shuffle(src.win.slice()), lose: shuffle(src.lose.slice()) };
  const pickHero = kind => {
    if (!bags[kind].length) bags[kind] = shuffle(src[kind].slice());
    return bags[kind].pop();
  };
  for (let no = 1; no <= 7; no++) {
    if (myWins === 4 || oppWins === 4) break;
    const myWin = forceWin ? true : Math.random() < myWinChance;
    let myScore = runs(), oppScore = runs();
    if (myWin) myScore = Math.max(myScore, oppScore + 1); else oppScore = Math.max(oppScore, myScore + 1);
    if (myWin) myWins++; else oppWins++;
    games.push({ no, score: [myScore, oppScore], hero: pickHero(myWin ? 'win' : 'lose'), win: myWin });
  }
  const winner = myWins === 4 ? 'my' : 'opp';
  const mvp = winner === 'my' && (forceWin || Math.random() < cl(0.22 + (myOverall - 50) * 0.008 + (o.mvpBonus || 0), 0.05, 0.92));
  return { winner, myWins, oppWins, games, mvp };
}
/* v5.1 — 7전 4선승제 마지막 승부처: 6차전까지 3승 3패 → 7차전 승패는 플레이어의 '마지막 승부 수' 선택(finaleWin)이 가른다. */
function simulateSeriesWithFinale(teamStrength, opponentStrength, myOverall, isBatter, finaleWin, opts) {
  const cl = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
  const o = opts || {};
  let myWins = 0, oppWins = 0;
  const games = [];
  const strengthDiff = teamStrength - opponentStrength;
  const playerBonus = (myOverall - 66) * 0.004;
  const myWinChance = cl(0.5 + strengthDiff * 2.4 + playerBonus + (o.winBonus || 0) * 0.4, 0.15, 0.9);
  const runs = () => { let r = 0; for (let i = 0; i < 9; i++) if (Math.random() < 0.36) r++; return Math.min(r, 11); };
  const src = SERIES_HEROES[isBatter ? 'bat' : 'pit'];
  const bags = { win: shuffle(src.win.slice()), lose: shuffle(src.lose.slice()) };
  const pickHero = kind => { if (!bags[kind].length) bags[kind] = shuffle(src[kind].slice()); return bags[kind].pop(); };
  for (let no = 1; no <= 6; no++) {
    const myWin = myWins >= 3 ? false : (oppWins >= 3 ? true : Math.random() < myWinChance);
    let myScore = runs(), oppScore = runs();
    if (myWin) myScore = Math.max(myScore, oppScore + 1); else oppScore = Math.max(oppScore, myScore + 1);
    if (myWin) myWins++; else oppWins++;
    games.push({ no, score: [myScore, oppScore], hero: pickHero(myWin ? 'win' : 'lose'), win: myWin });
  }
  const no = 7;
  const myWin = !!finaleWin;
  let myScore = runs(), oppScore = runs();
  if (myWin) myScore = Math.max(myScore, oppScore + 1); else oppScore = Math.max(oppScore, myScore + 1);
  if (myWin) myWins++; else oppWins++;
  games.push({ no, score: [myScore, oppScore], hero: pickHero(myWin ? 'win' : 'lose'), win: myWin });
  const winner = myWins >= 4 ? 'my' : 'opp';
  const mvp = winner === 'my' && (finaleWin && (o.mvpBonus || 0) > 0.05 || Math.random() < cl(0.22 + (myOverall - 50) * 0.008 + (o.mvpBonus || 0), 0.05, 0.92));
  return { winner, myWins, oppWins, games, mvp };
}
function seriesNum(v) { return (v === null || v === undefined || v === '') ? NaN : Number(v); }
// Repair saved/legacy series objects: backfill my/oppW from games, and guarantee no repeated highlight line inside a series.
function sanitizeFinal(f, isBatter) {
  if (!f || typeof f !== 'object') return f;
  const raw = Array.isArray(f.games) ? f.games : [];
  const pool = SERIES_HEROES[isBatter ? 'bat' : 'pit'];
  const used = { win: new Set(), lose: new Set() };
  const spare = { win: shuffle(pool.win.slice()), lose: shuffle(pool.lose.slice()) };
  const games = raw.map((g, i) => {
    if (!g || typeof g !== 'object') return g;
    const kind = g.win ? 'win' : 'lose';
    let h = g.hero;
    const prevH = i > 0 && raw[i - 1] ? raw[i - 1].hero : null;
    if (!h || used[kind].has(h) || h === prevH) {
      let cand = spare[kind].find(x => !used[kind].has(x));
      if (!cand) { const base = pool[kind][i % pool[kind].length]; cand = base + ' (하이라이트 ' + (i + 1) + ')'; }
      h = cand;
    }
    used[kind].add(h);
    return h === g.hero ? g : { ...g, hero: h };
  });
  f.games = games;
  const w = games.filter(g => g && g.win).length, l = games.filter(g => g && !g.win).length;
  let my = seriesNum(f.my); if (!Number.isFinite(my)) my = seriesNum(f.myW); if (!Number.isFinite(my)) my = games.length ? w : NaN;
  let opp = seriesNum(f.oppW); if (!Number.isFinite(opp)) opp = seriesNum(f.oppWins); if (!Number.isFinite(opp)) opp = games.length ? l : NaN;
  if (Number.isFinite(my)) f.my = my;
  if (Number.isFinite(opp)) f.oppW = opp;
  return f;
}

/* ================= trainings ================= */
const TRAININGS = {
  bat: { label: '타격 훈련', icon: '⚾', desc: '컨택 · 파워 · 선구안', keys: ['contact', 'power', 'eye'], who: ['batter', 'two'] },
  speed: { label: '주루·수비 훈련', icon: '🧤', desc: '주력 · 수비 · 클러치', keys: ['speed', 'field', 'clutch'], who: ['batter', 'two'] },
  pitch: { label: '불펜 피칭', icon: '⚾', desc: '구속 · 제어 · 제구', keys: ['velo', 'control'], who: ['pitcher', 'two'] },
  arsenal: { label: '변화구 연마', icon: '🌀', desc: '변화구 · 무브먼트 · 위기관리', keys: ['break', 'movement', 'command'], who: ['pitcher', 'two'] },
  body: { label: '웨이트 트레이닝', icon: '🏋️', desc: '체력·스태미나 보강', keys: ['stamina'], who: ['pitcher', 'two'] },
  rest: { label: '회복·컨디션 관리', icon: '🧊', desc: '피로 -24 · 컨디션 +14', keys: [], who: ['batter', 'pitcher', 'two'] }
};
function doTraining(id) {
  if (!state || state.pending) return;
  const p = state.p;
  if (p.phase === 'retired' || p.phase === 'route') return;
  if (p.training <= 0) { toast('이번 시즌 훈련은 다 마쳤습니다.'); return; }
  const tr = TRAININGS[id];
  if (!tr || !tr.who.includes(p.position)) return;
  if (id === 'rest') {
    p.fatigue = clamp(p.fatigue - 24, 0, 100);
    p.condition = clamp(p.condition + 14, 0, 100);
    p.training--;
    toast('푹 쉬었다. 몸이 가볍다. (피로 -24, 컨디션 +14)');
  } else {
    const gained = [];
    tr.keys.forEach(k => {
      if (p.position === 'batter' && !BAT_KEYS.includes(k)) return;
      if (p.position === 'pitcher' && BAT_KEYS.includes(k)) return;
      const g = 1 + (chance(0.45) ? 1 : 0) + (state.focus.includes(k) ? 1 : 0);
      const d = addStat(p, k, g, null);
      if (d > 0) gained.push(`${SKILL[k]} +${d}`);
    });
    p.fatigue = clamp(p.fatigue + (p.position === 'two' ? 9 : 6), 0, 100);
    p.condition = clamp(p.condition - 3, 0, 100);
    p.training--;
    p.overall = calcOvr(p);
    p.peakOvr = Math.max(p.peakOvr, p.overall);
    if (state.god && state.god.injuryImmune) { p.fatigue = 0; p.condition = 100; }
    toast(`${tr.label} 완료! ${gained.join(' · ') || '효과 없음'}`);
  }
  save(); renderGame();
}

/* ================= events ================= */
const EVENTS = [
  {
    id: 'slump', icon: '📉', tag: '시즌 중', weight: 3,
    title: '찾아온 슬럼프',
    text: '최근 10경기 타율 .112. 방망이도, 글러브도 무겁게 느껴진다. 코치가 슬쩍 다가온다. "…뭐 좀 바꿔볼까?"',
    opts: [
      { t: '영상 분석으로 폼 교정', d: '컨택 +2 · 감독 신뢰 +3 · 피로 +4', run(p) { addStat(p, 'contact', 2); p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.fatigue = clamp(p.fatigue + 4, 0, 100); return '밤늦게까지 영상을 돌려봤다. 방망이 궤도가 잡혔다. (컨택 +2, 감독 신뢰 +3)'; } },
      { t: '하루 푹 쉬어 머리를 비운다', d: '컨디션 +12 · 피로 -14 · 사기 +3', run(p) { p.condition = clamp(p.condition + 12, 0, 100); p.fatigue = clamp(p.fatigue - 14, 0, 100); p.morale = clamp(p.morale + 3, 0, 100); return '하루를 통째로 쉬었다. 다음 날 방망이가 다시 가볍게 느껴졌다.'; } },
      { t: '이 악물고 300개 특타', d: '파워 +2 · 컨택 +1 · 피로 +10', run(p) { addStat(p, 'power', 2); addStat(p, 'contact', 1); p.fatigue = clamp(p.fatigue + 10, 0, 100); return '손바닥에 물집이 잡히도록 방망이를 휘둘렀다. 타구가 달라졌다. (파워 +2, 컨택 +1)'; } }
    ]
  },
  {
    id: 'hot', icon: '🔥', tag: '시즌 중', weight: 2,
    title: '전국이 주목하는 폼',
    text: '최근 8경기에서 홈런 5방. 관중석에서 당신의 이름이 들린다. 기자들이 인터뷰를 요청한다.',
    opts: [
      { t: '당당하게 인터뷰한다', d: '인기 +6 · 컨디션 -3', run(p) { p.fame = clamp(p.fame + 6, 0, 100); p.condition = clamp(p.condition - 3, 0, 100); return '카메라 앞에서 미소를 띄우자 팬심이 들썩였다. (인기 +6)'; } },
      { t: '루틴을 그대로 지킨다', d: '감독 신뢰 +3 · 컨디션 +5', run(p) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.condition = clamp(p.condition + 5, 0, 100); return '코치는 고개를 끄덕였다. "이런 선수가 오래 가는 거지." (신뢰 +3)'; } },
      { t: 'SNS에 글을 올린다', d: '인기 +4 · 사기 +4', run(p) { p.fame = clamp(p.fame + 4, 0, 100); p.morale = clamp(p.morale + 4, 0, 100); return '팬들이 댓글 수백 개를 달았다. 기분 좋은 하루. (인기 +4)'; } }
    ]
  },
  {
    id: 'body', icon: '🩹', tag: '시즌 중', weight: 2, when: (p) => p.fatigue >= 52,
    title: '몸이 보내는 경고',
    text: '아침에 일어나니 어깨와 옆구리가 뻐근하다. 트레이너가 걱정스러운 얼굴로 묻는다. "오늘 무리하실 건가요?"',
    opts: [
      { t: '관리받으며 출전한다', d: '인기 +3 · 부상 위험 조금', run(p) { p.fame = clamp(p.fame + 3, 0, 100); p.fatigue = clamp(p.fatigue + 4, 0, 100); if (chance(0.25)) { p.injuryNote = '무리한 출전 끝에 옆구리 부상. 시즌 막판을 날렸다.'; return '결국 옆구리 통증이 왔다. 시즌 막판 경기를 놓쳤다.'; } return '테이핑을 하고 그라운드에 올랐다. 통증을 이겨내고 안타를 때렸다! (인기 +3)'; } },
      { t: '하루 휴식한다', d: '컨디션 +12 · 피로 -15', run(p) { p.condition = clamp(p.condition + 12, 0, 100); p.fatigue = clamp(p.fatigue - 15, 0, 100); return '하루 푹 쉬었다. 다음 경기에서 몸이 한결 가볍다.'; } },
      { t: '주사 놓고 강행한다', d: '인기 +5 · 감독 신뢰 +4 · 부상 위험 큼', run(p) { p.fame = clamp(p.fame + 5, 0, 100); p.coachTrust = clamp(p.coachTrust + 4, 0, 99); if (chance(0.45)) { p.injuryNote = '주사를 놓고 뛰다 결국 부상을 키웠다.'; return '그라운드에 절뚝이며 끌려나왔다. 감독의 얼굴이 굳었다.'; } return '투혼의 플레이! 관중이 일제히 일어났다. (인기 +5, 신뢰 +4)'; } }
    ]
  },
  {
    id: 'coach', icon: '🧢', tag: '시즌 중', weight: 2,
    title: '감독 교체',
    text: '성적 부진으로 감독이 물러났다. 새 감독이 취임 첫날 선수들을 한 명씩 불러 면담한다.',
    opts: [
      { t: '첫인상 남기기', d: '감독 신뢰 +6 · 피로 +5', run(p) { p.coachTrust = clamp(p.coachTrust + 6, 0, 99); p.fatigue = clamp(p.fatigue + 5, 0, 100); return '"난 네가 마음에 들어. 내일부터 앞에서 보자." (감독 신뢰 +6)'; } },
      { t: '내 루틴대로 조용히', d: '감독 신뢰 +1 · 컨디션 +5', run(p) { p.coachTrust = clamp(p.coachTrust + 1, 0, 99); p.condition = clamp(p.condition + 5, 0, 100); return '말보다 몸으로 보여주겠다고 다짐했다. (컨디션 +5)'; } },
      { t: '주장 역할을 자원한다', d: '감독 신뢰 +4 · 인기 +3 · 사기 +3', run(p) { p.coachTrust = clamp(p.coachTrust + 4, 0, 99); p.fame = clamp(p.fame + 3, 0, 100); p.morale = clamp(p.morale + 3, 0, 100); return '라커룸 리더가 됐다. 동료들이 당신을 따르기 시작했다.'; } }
    ]
  },
  {
    id: 'rival', icon: '⚔️', tag: '시즌 중', weight: 2,
    title: '라이벌 등장',
    text: '같은 포지션에 기대주가 입단했다. 기자들이 벌써 "둘 중 누가 주전인가" 기사를 쓰고 있다.',
    opts: [
      { t: '정면 돌파한다', d: '주력 능력치 +1 · 감독 신뢰 +3', run(p) { const k = p.position === 'pitcher' ? 'velo' : 'contact'; addStat(p, k, 2); p.coachTrust = clamp(p.coachTrust + 3, 0, 99); return `경쟁을 즐겼다. 오늘도 누구보다 먼저 나와 훈련했다. (${SKILL[k]} +2, 신뢰 +3)`; } },
      { t: '먼저 다가가 조언을 구한다', d: '사기 +5 · 선구안/위기관리 +2', run(p) { p.morale = clamp(p.morale + 5, 0, 100); addStat(p, p.position === 'pitcher' ? 'command' : 'eye', 2); return '둘은 금세 친구가 됐다. 서로의 약점을 보완해줬다.'; } },
      { t: '신경 쓰지 않는다', d: '인기 +2 · 컨디션 +5', run(p) { p.fame = clamp(p.fame + 2, 0, 100); p.condition = clamp(p.condition + 5, 0, 100); return '신경 쓰지 않고 내 것만 했다. 그게 답이었다.'; } }
    ]
  },
  {
    id: 'media', icon: '📱', tag: '시즌 중', weight: 2, when: (p) => p.fame >= 25,
    title: '인터넷 논란',
    text: '커뮤니티에 당신의 태도가 늘어놓은 글이 올라왔다. 조회수가 벌써 10만을 넘었다.',
    opts: [
      { t: '직접 해명한다', d: '인기 +5 또는 -4', run(p) { if (chance(0.7)) { p.fame = clamp(p.fame + 5, 0, 100); return '진심이 통했다. 여론이 금세 돌아섰다. (인기 +5)'; } p.fame = clamp(p.fame - 4, 0, 100); return '말이 조금 길어졌다. 악플이 더 붙었다. (인기 -4)'; } },
      { t: '묵묵히 경기로 답한다', d: '감독 신뢰 +3 · 사기 +2', run(p) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.morale = clamp(p.morale + 2, 0, 100); return '다음 경기 멀티히트. 커뮤니티에 "역시 말보다 실력" 글이 올라왔다.'; } },
      { t: 'SNS를 잠시 닫는다', d: '컨디션 +6 · 피로 -6', run(p) { p.condition = clamp(p.condition + 6, 0, 100); p.fatigue = clamp(p.fatigue - 6, 0, 100); return '휴대폰을 끄니 마음이 편해졌다.'; } }
    ]
  },
  {
    id: 'scout', icon: '🕵️', tag: '시즌 중', weight: 3, when: (p) => p.phase === 'pro' && p.league === 'KBO' && p.overall >= 76 && p.age <= 31,
    title: '메이저리그 스카우트 방문',
    text: '관중석에 메이저리그 구단 스카우트가 앉았다. 그들의 노트북에 당신 이름이 적혀 있다.',
    opts: [
      { t: '가장 큰 무대에서 보여준다', d: '드래프트 평가 상승 · 컨디션 -4 · 인기 +3', run(p) { p.scout += rnd(6, 10); p.condition = clamp(p.condition - 4, 0, 100); p.fame = clamp(p.fame + 3, 0, 100); return '스카우트의 펜이 쉴 새 없이 움직였다. (해외 평가 상승)'; } },
      { t: '팀에 집중한다', d: '감독 신뢰 +3', run(p) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); return '감독은 "저런 선수가 우리 팀에 있다는 게 자랑"이라고 웃었다.'; } }
    ]
  },
  {
    id: 'derby', icon: '💥', tag: '시즌 중', weight: 2, when: (p) => p.fame >= 40 && p.position !== 'pitcher' && p.bat.power >= 70,
    title: '올스타 홈런 더비',
    text: '올스타전 홈런 더비 초청장이 날아왔다. 전국 중계다.',
    opts: [
      { t: '출전한다', d: '인기 +7 · 사기 +4', run(p) { p.fame = clamp(p.fame + 7, 0, 100); p.morale = clamp(p.morale + 4, 0, 100); return '대포를 쏴댔다. 관중이 이름을 연호했다. (인기 +7)'; } },
      { t: '휴식을 택한다', d: '컨디션 +8 · 피로 -8', run(p) { p.condition = clamp(p.condition + 8, 0, 100); p.fatigue = clamp(p.fatigue - 8, 0, 100); return '휴가처럼 보낸 올스타 브레이크. 후반기 체력이 살아났다.'; } }
    ]
  },
  {
    id: 'night', icon: '🍺', tag: '시즌 중', weight: 2,
    title: '선배의 밤 유혹',
    text: '"야, 오늘 한잔하자. 인생이 그렇게 재미없어도 되나?" 선배가 어깨를 감싼다.',
    opts: [
      { t: '정중히 거절하고 웨이트', d: '감독 신뢰 +2 · 스태미나/파워 +1', run(p) { p.coachTrust = clamp(p.coachTrust + 2, 0, 99); addStat(p, p.position === 'pitcher' ? 'stamina' : 'power', 1); return '혼자 남은 체육관이 오히려 편했다.'; } },
      { t: '한 잔만 하고 들어간다', d: '사기 +5 · 컨디션 -8', run(p) { p.morale = clamp(p.morale + 5, 0, 100); p.condition = clamp(p.condition - 8, 0, 100); return '즐거운 밤이었다… 다음 날 훈련은 힘들었다. (사기 +5, 컨디션 -8)'; } }
    ]
  },
  {
    id: 'fanletter', icon: '💌', tag: '시즌 중', weight: 2,
    title: '어린 팬의 편지',
    text: '"저도 야구 선수가 되고 싶어요. 어떻게 하면 될까요?" 삐뚤빼뚤한 글씨로 적힌 편지가 왔다.',
    opts: [
      { t: '정성껏 답장을 쓴다', d: '사기 +5 · 인기 +2', run(p) { p.morale = clamp(p.morale + 5, 0, 100); p.fame = clamp(p.fame + 2, 0, 100); return '편지를 읽은 아이가 기뻐했다고 한다. 마음이 따뜻해졌다.'; } },
      { t: '사인한 공을 선물한다', d: '인기 +4 · 사기 +2', run(p) { p.fame = clamp(p.fame + 4, 0, 100); p.morale = clamp(p.morale + 2, 0, 100); return '그 아이의 첫 번째 야구공이 됐다. (인기 +4)'; } }
    ]
  },
  {
    id: 'focuscoach', icon: '🧭', tag: '시즌 중', weight: 2,
    title: '코치의 육성 제안',
    text: '코치가 데이터를 들고 왔다. "너는 이 능력치를 키워야 더 크게 될 것 같다."',
    opts: [
      { t: '제안을 받아들인다', d: '약한 능력치 +3 · 감독 신뢰 +2', run(p) { const keys = relevantKeys(p).slice().sort((a, b) => getStat(p, a) - getStat(p, b)); const k = keys[0]; addStat(p, k, 3); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return `약점으로 지적된 ${SKILL[k]}를 집중적으로 키웠다. (+3)`; } },
      { t: '지금 집중 육성을 유지한다', d: '감독 신뢰 +2 · 집중 능력치 +1', run(p) { p.coachTrust = clamp(p.coachTrust + 2, 0, 99); state.focus.forEach(k => addStat(p, k, 1)); return '내 길을 걸었다. 집중 육성 능력치가 조금 더 자랐다.'; } }
    ]
  },
  {
    id: 'callup', icon: '📣', tag: '시즌 중', weight: 3, when: (p) => p.phase === 'minor',
    title: '콜업이 가까워졌다',
    text: '1군 코치가 구장을 찾아왔다. "좋은 소식을 들었어. 조금만 더 보여주면 부를 거야."',
    opts: [
      { t: '실전 감각을 끌어올린다', d: '주력 능력치 +2 · 컨디션 -4', run(p) { const k = p.position === 'pitcher' ? 'velo' : 'contact'; addStat(p, k, 2); p.condition = clamp(p.condition - 4, 0, 100); return `1군 코치 앞에서 완벽한 플레이를 보여줬다. (${SKILL[k]} +2)`; } },
      { t: '체력을 비축한다', d: '컨디션 +8 · 피로 -10', run(p) { p.condition = clamp(p.condition + 8, 0, 100); p.fatigue = clamp(p.fatigue - 10, 0, 100); return '컨디션을 최상으로 끌어올렸다. 콜업을 기다린다.'; } }
    ]
  },
  {
    id: 'schoolscout', icon: '👀', tag: '시즌 중', weight: 2, when: (p) => p.phase === 'school' || p.phase === 'college',
    title: '스카우트가 지켜본다',
    text: '관중석에 프로 구단 스카우트들의 노트가 펼쳐져 있다. 오늘 활약이 드래프트 순번을 바꾼다.',
    opts: [
      { t: '정석대로 안정적으로', d: '감독 신뢰 +3 · 드래프트 평가 +2', run(p) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.scout += 2; return '실수 없는 플레이. 스카우트들이 고개를 끄덕였다.'; } },
      { t: '화려한 플레이를 시도한다', d: '주력·수비 +2 · 인기 +3', run(p) { addStat(p, 'field', 2); p.fame = clamp(p.fame + 3, 0, 100); p.scout += 3; return '다이빙 캐치 성공! 관중이 함성을 질렀다. (수비 +2)'; } }
    ]
  }
  ,{
    id: 'callupcall', icon: '📞', tag: '시즌 중', weight: 2,
    title: '감독의 갑작스러운 호출',
    text: '주전 선수의 컨디션 난조로 갑자기 선발 출전 기회가 찾아왔다. "오늘, 네가 나가."',
    opts: [
      { t: '무조건 출전한다', d: '인기 +4 · 감독 신뢰 +4 · 피로 +6', run(p) { p.fame = clamp(p.fame + 4, 0, 100); p.coachTrust = clamp(p.coachTrust + 4, 0, 99); p.fatigue = clamp(p.fatigue + 6, 0, 100); return '기회를 놓치지 않았다. 그라운드에서 미친 존재감을 보여줬다!'; } },
      { t: '컨디션을 위해 휴식한다', d: '컨디션 +10 · 피로 -10', run(p) { p.condition = clamp(p.condition + 10, 0, 100); p.fatigue = clamp(p.fatigue - 10, 0, 100); return '몸을 아꼈다. 더 큰 무대를 위해.'; } },
      { t: '감독에게 작전을 묻는다', d: '감독 신뢰 +5 · 선구안/위기관리 +1', run(p) { p.coachTrust = clamp(p.coachTrust + 5, 0, 99); addStat(p, p.position === 'pitcher' ? 'command' : 'eye', 1); return '감독의 요구를 정확히 이해했다. 완벽한 플레이를 펼쳤다.'; } }
    ]
  },
  {
    id: 'foreign', icon: '🌏', tag: '시즌 중', weight: 2,
    title: '외국인 선수의 등장',
    text: '구단이 새 외국인 선수를 영입했다. 같은 포지션이다. 라커룸 공기가 팽팽하다.',
    opts: [
      { t: '정면 승부한다', d: '주력 능력치 +2 · 감독 신뢰 +2', run(p) { addStat(p, p.position === 'pitcher' ? 'velo' : 'power', 2); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return '경쟁 상대가 생기니 오히려 불이 붙었다. (능력치 +2)'; } },
      { t: '개인 훈련에 집중한다', d: '선구안/제구 +2 · 피로 +3', run(p) { addStat(p, p.position === 'pitcher' ? 'control' : 'eye', 2); p.fatigue = clamp(p.fatigue + 3, 0, 100); return '남들보다 일찍 나와 남들보다 늦게 들어갔다.'; } },
      { t: '동료와 협력한다', d: '사기 +4 · 감독 신뢰 +2', run(p) { p.morale = clamp(p.morale + 4, 0, 100); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return '말이 안 통해도 야구는 통해… 금세 친해졌다.'; } }
    ]
  },
  {
    id: 'allstarvote', icon: '🗳️', tag: '시즌 중', weight: 2, when: (p) => p.fame >= 30,
    title: '올스타 팬 투표',
    text: '팬 투표에서 상위권에 올랐다. 이름이 실시간 검색어에까지 떴다.',
    opts: [
      { t: '팬들에게 감사 인사', d: '인기 +5 · 사기 +3', run(p) { p.fame = clamp(p.fame + 5, 0, 100); p.morale = clamp(p.morale + 3, 0, 100); return '보드에 "감사합니다" 한 줄. 팬들이 더 열광했다. (인기 +5)'; } },
      { t: '경기에만 집중한다', d: '감독 신뢰 +3 · 컨디션 +4', run(p) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.condition = clamp(p.condition + 4, 0, 100); return '투표 얘기엔 관심 없다. "그라운드에서 보여주겠다."'; } },
      { t: 'SNS 활동을 시작한다', d: '인기 +3 · 사기 +2', run(p) { p.fame = clamp(p.fame + 3, 0, 100); p.morale = clamp(p.morale + 2, 0, 100); return '팬 소통에 재미를 붙였다. (인기 +3)'; } }
    ]
  },
  {
    id: 'traderumor', icon: '📰', tag: '시즌 중', weight: 2, when: (p) => p.phase === 'pro',
    title: '트레이드 루머',
    text: '다른 구단이 당신에게 관심을 보인다는 소문이 퍼졌다. 기자들이 확인을 묻는다.',
    opts: [
      { t: '현 소속팀 잔류 희망', d: '감독 신뢰 +4 · 사기 +2', run(p) { p.coachTrust = clamp(p.coachTrust + 4, 0, 99); p.morale = clamp(p.morale + 2, 0, 100); return '"난 여기서 우승하고 싶다." 감독이 흐뭇하게 웃었다.'; } },
      { t: '이적에 관심 표시', d: '인기 +3 · 감독 신뢰 -3', run(p) { p.fame = clamp(p.fame + 3, 0, 100); p.coachTrust = clamp(p.coachTrust - 3, 0, 99); return '숙제다운 대답이었다. 라커룸이 술렁였다.'; } },
      { t: '구단과 직접 상담한다', d: '감독 신뢰 +2 · 컨디션 +5', run(p) { p.coachTrust = clamp(p.coachTrust + 2, 0, 99); p.condition = clamp(p.condition + 5, 0, 100); return '구단과 솔직하게 이야기했다. 마음이 한결 가벼워졌다.'; } }
    ]
  }
];

/* ================= v5.1 season moments (시즌 중 인터랙티브 상황 카드 27종) & 결승 승부처 ================= */
function smod(ctx) { if (!ctx.mods) ctx.mods = {}; return ctx.mods; }
const SEASON_MOMENTS = [
  {
    id: 'rivalbases', icon: '💥', tag: '전반기', weight: 3, when: (p) => p.position !== 'pitcher',
    title: '라이벌전 만루 찬스', text: (p) => `오늘 상대는 라이벌 팀. 2사 만루, 풀카운트 승부가 걸려 있다. 전광판이 숨을 죽인다.`,
    opts: [
      { t: '초구부터 힘껏 돌린다', d: '파워로 담장을 노린다', chips: ['파워 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { addStat(p, 'power', 2); smod(ctx).hrRate += 0.004; smod(ctx).hrMul *= 1.06; p.fatigue = clamp(p.fatigue + 5, 0, 100); return '초구를 통째로 당겨 냈다. 타구의 무게감이 달라졌다. (파워 +2 · 홈런 감각 ↑)'; } },
      { t: '공을 오래 보고 걸어 나간다', d: '선구안으로 출루를 노린다', chips: ['출루 ↑', '안전'], risk: '안전', run(p, ctx) { addStat(p, 'eye', 1); smod(ctx).bbRate += 0.012; return '굴러 들어온 공은 모조리 골라냈다. 볼넷이 늘어나며 상대 배터리가 흔들렸다. (선구안 +1 · 볼넷 ↑)'; } },
      { t: '짧게 밀어 희생플라이', d: '팀 승리를 먼저 챙긴다', chips: ['타점 ↑', '팀 승리 ↑'], risk: '밸런스', run(p, ctx) { smod(ctx).rbi += 4; smod(ctx).teamWp += 0.01; smod(ctx).share += 0.01; p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return '깔끔하게 공을 밀어내 주자가 홈을 밟았다. 감독이 엄지를 들었다. (타점 +4 감각 · 팀 승률 ↑)'; } }
    ]
  },
  {
    id: 'scoutvisit', icon: '🕵️', tag: '전반기', weight: 3, when: (p) => p.phase === 'school' || p.phase === 'college',
    title: '프로 스카우트 방문', text: (p) => `관중석에 프로 구단 스카우트들이 노트를 펼쳤다. 오늘 하루가 드래프트 순번을 바꾼다.`,
    opts: [
      { t: '화려한 플레이로 어필한다', d: '다이빙 캐치·장타 도전', chips: ['스카우트 평가 ↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { p.scout = (p.scout || 0) + 4; p.fame = clamp(p.fame + 3, 0, 100); smod(ctx).share += 0.03; p.fatigue = clamp(p.fatigue + 4, 0, 100); return '몸을 던진 수비와 강한 타구. 스카우트들의 펜이 바쁘게 움직였다. (해외·드래프트 평가 +4)'; } },
      { t: '팀 승리부터 챙긴다', d: '궂은일도 마다하지 않는다', chips: ['감독 신뢰 ↑', '팀 승리 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 4, 0, 99); smod(ctx).teamWp += 0.012; addStat(p, p.position === 'pitcher' ? 'command' : 'field', 1); return '진루타와 견고한 수비. 감독은 "저런 선수를 데려가야 한다"고 웃었다. (신뢰 +4)'; } }
    ]
  },
  {
    id: 'pitcherslot', icon: '🧢', tag: '전반기', weight: 2, when: (p) => p.position !== 'batter' && p.phase !== 'school',
    title: '감독의 보직 제안', text: (p) => `감독이 불러 세웠다. "넌 어느 보직이 더 맞을 것 같나? 나는 네 의견을 듣고 싶다."`,
    opts: [
      { t: '선발로 도전해 보겠습니다', d: '이닝을 길게 가져가는 선발', chips: ['승리↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { p.role = p.position === 'two' ? p.role : '선발투수'; addStat(p, 'stamina', 1); smod(ctx).wpBonus += 0.03; smod(ctx).pitW += 1; p.fatigue = clamp(p.fatigue + 6, 0, 100); return '선발 마운드를 맡았다. 경기를 지배하는 법을 배워 간다. (선발 승리 ↑ · 스태미나 +1)'; } },
      { t: '불펜에서 꾸준히 던지겠습니다', d: '지친 날에도 마운드를 지킨다', chips: ['ERA ↓', '감독 신뢰 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 4, 0, 99); smod(ctx).pitEra -= 0.15; return '불펜의 기둥으로 자리 잡았다. 등판할 때마다 경기가 단단해졌다. (ERA ↓)'; } },
      { t: '마무리 승부욕을 보여주겠습니다', d: '마지막 아웃카운트의 주인공', chips: ['세이브 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { p.role = p.position === 'two' ? p.role : '마무리투수'; addStat(p, 'velo', 1); smod(ctx).svBonus += 0.05; p.fame = clamp(p.fame + 3, 0, 100); p.condition = clamp(p.condition - 4, 0, 100); return '9회가 찾아오면 마운드가 뜨겁다. "닫는 투수"라는 별명이 붙었다. (세이브 ↑ · 인기 +3)'; } }
    ]
  },
  {
    id: 'coachtest', icon: '📋', tag: '전반기', weight: 2, when: (p) => p.position !== 'pitcher',
    title: '감독의 주전 테스트', text: (p) => `감독이 백지와 펜을 들고 왔다. "이번 한 주는 내가 직접 평가할 테다. 뭘로 보여줄 건가?"`,
    opts: [
      { t: '수비로 증명한다', d: '실수 없는 안정감', chips: ['수비 ↑', '감독 신뢰 ↑'], risk: '안전', run(p, ctx) { addStat(p, 'field', 2); p.coachTrust = clamp(p.coachTrust + 3, 0, 99); return '범타를 안타로 바꾸는 호수비가 이어졌다. 감독의 체크 표시가 늘었다. (수비 +2 · 신뢰 +3)'; } },
      { t: '타격으로 증명한다', d: '장타·컨택으로 어필', chips: ['타격 ↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, 'contact', 1); addStat(p, 'power', 1); smod(ctx).batAvg += 0.007; p.fatigue = clamp(p.fatigue + 4, 0, 100); return '전 타석 과감하게 돌렸다. 주전 자리를 굳히는 한 주였다. (타격 감각 ↑)'; } },
      { t: '주루·작전으로 증명한다', d: '적극적인 도루와 진루', chips: ['주력 ↑', '팀 승리 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, 'speed', 2); smod(ctx).sb += 4; smod(ctx).teamWp += 0.008; return '2루를 훔치고, 희생타에 홈까지 들어왔다. 야구는 이렇게 하는 거다. (주력 +2 · 도루 ↑)'; } }
    ]
  },
  {
    id: 'fatigue', icon: '😮‍💨', tag: '전반기', weight: 2, when: (p) => true,
    title: '컨디션 난조', text: (p) => `최근 경기에서 몸이 무겁다. 트레이너가 "오늘 얼마나 무리할 건가요?"라고 묻는다.`,
    opts: [
      { t: '하루 완전 휴식', d: '회복에 모든 걸 건다', chips: ['컨디션 ↑', '피로 ↓'], risk: '안전', run(p, ctx) { p.condition = clamp(p.condition + 12, 0, 100); p.fatigue = clamp(p.fatigue - 14, 0, 100); smod(ctx).share -= 0.015; return '하루를 통째로 쉬었다. 다음 날 방망이와 공이 다시 가볍게 느껴졌다. (컨디션 +12 · 피로 -14)'; } },
      { t: '컨디셔닝으로 관리하며 출전', d: '루틴을 조금 돈다', chips: ['컨디션 ↑', '출전 유지'], risk: '밸런스', run(p, ctx) { p.condition = clamp(p.condition + 5, 0, 100); smod(ctx).share += 0.012; return '테이핑과 스트레칭으로 변수를 줄였다. 자리는 지켜냈다. (출전 비중 ↑)'; } },
      { t: '무리해서라도 계속 출전', d: '기회를 놓치지 않겠다', chips: ['인기 ↑', '부상 위험'], risk: '하이리스크', run(p, ctx) { p.fame = clamp(p.fame + 4, 0, 100); p.fatigue = clamp(p.fatigue + 10, 0, 100); smod(ctx).share += 0.03; if (chance(0.28)) { smod(ctx).share -= 0.08; p.injuryNote = '무리한 출전 끝에 햄스트링 부상. 시즌 중반 경기를 놓쳤다.'; return '결국 햄스트링이 당겼다. 시즌 중반 경기를 놓쳤다. (출전 비중 ↓)'; } return '지친 다리로도 안타를 쳐냈다. 관중이 이름을 불렀다. (인기 +4 · 출전 비중 ↑)'; } }
    ]
  },
  {
    id: 'injuryhonor', icon: '🩹', tag: '후반기', weight: 2, when: (p) => p.fatigue >= 35,
    title: '부상 투혼 vs 휴식', text: (p) => `어깨와 옆구리가 뻐근하다. 팀은 순위 싸움의 중요한 고비에 서 있다.`,
    opts: [
      { t: '테이핑하고 그라운드에 선다', d: '투혼의 플레이', chips: ['감독 신뢰 ↑', '부상 위험'], risk: '하이리스크', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 4, 0, 99); p.fame = clamp(p.fame + 3, 0, 100); smod(ctx).teamWp += 0.01; if (chance(0.3)) { smod(ctx).share -= 0.07; p.injuryNote = '주사를 놓고 뛰다 결국 부상을 키웠다.'; return '그라운드에 절뚝이며 끌려나왔다. 감독의 얼굴이 굳었다. (출전 비중 ↓)'; } return '투혼의 플레이! 관중이 일제히 일어섰다. (신뢰 +4 · 인기 +3)'; } },
      { t: '치료에 집중한다', d: '한 달 뒤를 위한 선택', chips: ['회복', '출전 ↓'], risk: '안전', run(p, ctx) { p.fatigue = clamp(p.fatigue - 12, 0, 100); p.condition = clamp(p.condition + 8, 0, 100); smod(ctx).share -= 0.025; return '재활 코치와 함께 몸을 되돌렸다. 시즌 막판에 힘을 낼 준비가 됐다. (피로 -12)'; } }
    ]
  },
  {
    id: 'slump', icon: '📉', tag: '전반기', weight: 2, when: (p) => p.position !== 'pitcher',
    title: '슬럼프 탈출 특훈', text: (p) => `최근 10경기 타율 .118. 코치가 데이터를 들고 다가온다. "…뭔가 바꿔볼까?"`,
    opts: [
      { t: '영상 분석으로 폼 교정', d: '밤늦게까지 영상을 돌려본다', chips: ['컨택 ↑', '성장 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, 'contact', 2); smod(ctx).growth += 1; p.fatigue = clamp(p.fatigue + 5, 0, 100); return '방망이 궤도가 잡혔다. 다음 날 3안타. (컨택 +2 · 성장 +1)'; } },
      { t: '기본기부터 다시 다진다', d: '티배팅 500개', chips: ['컨택 ↑', '선구안 ↑'], risk: '안전', run(p, ctx) { addStat(p, 'contact', 1); addStat(p, 'eye', 1); p.condition = clamp(p.condition + 4, 0, 100); return '손에 굳은살이 박였다. 스윙이 단순해졌다. (컨택 +1 · 선구안 +1)'; } },
      { t: '멘탈 코치와 상담', d: '머리를 비운다', chips: ['사기 ↑', '타격 감각 ↑'], risk: '안전', run(p, ctx) { p.morale = clamp(p.morale + 7, 0, 100); smod(ctx).batAvg += 0.006; return '"결과가 아니라 과정에 집중하세요." 말이 씨가 됐다. 방망이가 편해졌다. (타격 감각 ↑)'; } }
    ]
  },
  {
    id: 'twobalance', icon: '⚖️', tag: '전반기', weight: 4, when: (p) => p.position === 'two',
    title: '이도류 체력 배분', text: (p) => `타석과 마운드를 함께 뛰는 몸이 무겁다. 코치진이 "이번 시즌은 어느 쪽에 무게를 둘 건가요?"라고 묻는다.`,
    opts: [
      { t: '타격에 집중한다', d: '방망이에 무게를 싣는다', chips: ['타격 ↑', '투구 ↓'], risk: '밸런스', run(p, ctx) { smod(ctx).batAvg += 0.012; smod(ctx).hrMul *= 1.05; smod(ctx).pitEra += 0.2; p.fatigue = clamp(p.fatigue - 4, 0, 100); return '배팅 케이지에 모든 시간을 쏟았다. 타석이 넓어 보인다. (타격 ↑ · 투구 ↓)'; } },
      { t: '투구에 집중한다', d: '마운드에 무게를 싣는다', chips: ['투구 ↑', '타격 ↓'], risk: '밸런스', run(p, ctx) { smod(ctx).pitEra -= 0.3; smod(ctx).k9Mul *= 1.08; smod(ctx).batAvg -= 0.008; p.fatigue = clamp(p.fatigue - 4, 0, 100); return '불펜에서 구위를 끌어올렸다. 타자들이 타이밍을 못 잡는다. (투구 ↑ · 타격 ↓)'; } },
      { t: '균형을 지킨다', d: '이도류의 길을 지킨다', chips: ['균형', '피로 ↓'], risk: '안전', run(p, ctx) { smod(ctx).share += 0.02; smod(ctx).batAvg += 0.004; smod(ctx).pitEra -= 0.1; p.fatigue = clamp(p.fatigue - 8, 0, 100); return '스케줄을 다시 짰다. 두 마리 토끼를 다 잡을 체력이 생겼다. (출전 비중 ↑ · 피로 -8)'; } }
    ]
  },
  {
    id: 'steal', icon: '🏃', tag: '전반기', weight: 2, when: (p) => p.position !== 'pitcher',
    title: '도루·번트 작전 선택', text: (p) => `1루 주자로 나가 있다. 1사, 클린업 앞. 덕아웃에서 사인이 오간다.`,
    opts: [
      { t: '그린라이트 — 다음 투구에 뛴다', d: '배터리의 허를 찌른다', chips: ['도루 ↑', '스피드 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { addStat(p, 'speed', 1); smod(ctx).sb += 6; if (chance(0.3)) { smod(ctx).sb -= 4; smod(ctx).teamWp -= 0.008; return '상대 배터리가 완벽하게 읽었다. 2루에서 아웃됐다. (도루 도전 실패)'; } return '첫 투구에 폭발적으로 뛰었다. 여유 있게 세이프! (도루 ↑ · 스피드 +1)'; } },
      { t: '번트로 주자를 보낸다', d: '스코어링 포지션을 만든다', chips: ['팀 승리 ↑', '감독 신뢰 ↑'], risk: '안전', run(p, ctx) { smod(ctx).teamWp += 0.012; smod(ctx).rbi += 2; p.coachTrust = clamp(p.coachTrust + 3, 0, 99); return '깔끔한 번트로 2루 기회를 만들었다. 다음 타석에서 점수가 났다. (팀 승률 ↑ · 신뢰 +3)'; } },
      { t: '자유 타격 — 내 스윙을 믿는다', d: '그대로 공을 기다린다', chips: ['타격 감각 ↑'], risk: '밸런스', run(p, ctx) { smod(ctx).batAvg += 0.006; smod(ctx).rbi += 2; return '사인대로 돌리니 우전 안타가 터졌다. (타격 감각 ↑ · 타점 +2)'; } }
    ]
  },
  {
    id: 'sns', icon: '📱', tag: '전반기', weight: 2, when: (p) => true,
    title: 'SNS·팬 화제 대응', text: (p) => `당신의 플라이가 커뮤니티에 올라가 조회수 20만을 넘겼다. 기자들이 인터뷰를 요청한다.`,
    opts: [
      { t: '팬 소통에 나선다', d: '인터뷰·SNS 답장까지', chips: ['인기 ↑', '컨디션 ↓'], risk: '밸런스', run(p, ctx) { p.fame = clamp(p.fame + 6, 0, 100); p.condition = clamp(p.condition - 3, 0, 100); return '카메라 앞에서 미소를 띄웠다. 팬심이 들썩였다. (인기 +6)'; } },
      { t: '마이크를 끄고 집중한다', d: '말보다 실력으로', chips: ['감독 신뢰 ↑', '컨디션 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.condition = clamp(p.condition + 5, 0, 100); return '"그라운드에서 보여주겠다." 다음 경기 멀티히트. (신뢰 +3 · 컨디션 +5)'; } },
      { t: '팬 커뮤니티 이벤트를 제안한다', d: '구단과 팬을 잇는다', chips: ['인기 ↑', '사기 ↑'], risk: '안전', run(p, ctx) { p.fame = clamp(p.fame + 3, 0, 100); p.morale = clamp(p.morale + 4, 0, 100); return '구단 SNS에 내 아이디어가 채택됐다. 팬들이 댓글 수백 개를 달았다. (인기 +3 · 사기 +4)'; } }
    ]
  },
  {
    id: 'traderumor', icon: '📰', tag: '후반기', weight: 2, when: (p) => p.phase === 'pro',
    title: '트레이드 루머 대응', text: (p) => `다른 구단이 당신에게 관심을 보인다는 소문이 퍼졌다. 기자들이 확인을 묻는다.`,
    opts: [
      { t: '잔류 의사를 밝힌다', d: '"여기서 우승하고 싶다"', chips: ['감독 신뢰 ↑', '사기 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 5, 0, 99); p.morale = clamp(p.morale + 3, 0, 100); smod(ctx).teamWp += 0.008; return '감독이 흐뭇하게 웃었다. 라커룸 분위기가 하나가 됐다. (신뢰 +5)'; } },
      { t: '이적에 열려 있다고 답한다', d: '새 무대도 두렵지 않다', chips: ['인기 ↑', '감독 신뢰 ↓'], risk: '하이리스크', run(p, ctx) { p.fame = clamp(p.fame + 3, 0, 100); p.coachTrust = clamp(p.coachTrust - 3, 0, 99); smod(ctx).share -= 0.02; return '라커룸이 술렁였다. 감독의 표정이 굳었다. (인기 +3 · 신뢰 -3)'; } },
      { t: '구단과 직접 상담한다', d: '솔직하게 이야기한다', chips: ['신뢰 ↑', '컨디션 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 2, 0, 99); p.condition = clamp(p.condition + 5, 0, 100); return '구단과 솔직하게 대화했다. 마음이 한결 가벼워졌다. (신뢰 +2 · 컨디션 +5)'; } }
    ]
  },
  {
    id: 'allstar', icon: '⭐', tag: '후반기', weight: 2, when: (p) => (p.phase === 'pro' || p.phase === 'minor') && p.fame >= 20,
    title: '올스타 팬 투표', text: (p) => `팬 투표에서 상위권에 올랐다. 이름이 실시간 검색어에까지 떴다.`,
    opts: [
      { t: '팬 투표 캠페인에 함께한다', d: '구단 SNS와 팬 소통', chips: ['인기 ↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { p.fame = clamp(p.fame + 6, 0, 100); p.fatigue = clamp(p.fatigue + 3, 0, 100); smod(ctx).mvpBonus += 3; return '투표함이 뜨거워졌다. 올스타전 무대에 설 가능성이 커졌다. (인기 +6)'; } },
      { t: '경기에만 집중한다', d: '투표는 팬들의 몫', chips: ['컨디션 ↑', '감독 신뢰 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.condition = clamp(p.condition + 4, 0, 100); return '"그라운드에서 보여주겠다." 그 말대로였다. (컨디션 +4)'; } }
    ]
  },
  {
    id: 'leader', icon: '🧭', tag: '후반기', weight: 2, when: (p) => p.phase !== 'school' || p.grade >= 3,
    title: '더그아웃 리더십', text: (p) => `후배 선수들이 당신의 루틴을 몰래 따라 한다. 코치가 "주장을 맡아볼래?"라고 묻는다.`,
    opts: [
      { t: '주장을 맡아 라커룸을 하나로', d: '무거운 책임, 큰 신뢰', chips: ['감독 신뢰 ↑', '팀 승리 ↑'], risk: '밸런스', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 6, 0, 99); p.fame = clamp(p.fame + 4, 0, 100); smod(ctx).teamWp += 0.012; p.fatigue = clamp(p.fatigue + 4, 0, 100); return '주장 완장을 찼다. 동료들이 당신을 따르기 시작했다. (신뢰 +6 · 팀 승률 ↑)'; } },
      { t: '내 루틴부터 완벽하게 지킨다', d: '몸으로 보여준다', chips: ['컨디션 ↑', '출전 비중 ↑'], risk: '안전', run(p, ctx) { p.condition = clamp(p.condition + 6, 0, 100); smod(ctx).share += 0.012; return '누구보다 먼저 나와 누구보다 늦게 들어갔다. (컨디션 +6 · 출전 ↑)'; } },
      { t: '후배들을 챙긴다', d: '같이 성장하는 법', chips: ['사기 ↑', '신뢰 ↑'], risk: '안전', run(p, ctx) { p.morale = clamp(p.morale + 5, 0, 100); p.coachTrust = clamp(p.coachTrust + 3, 0, 99); return '후배의 질문이 줄 세워졌다. 팀 분위기가 밝아졌다. (사기 +5 · 신뢰 +3)'; } }
    ]
  },
  {
    id: 'rain', icon: '🌧️', tag: '후반기', weight: 2, when: (p) => true,
    title: '우천 취소일 활용', text: (p) => `경기가 비로 취소됐다. 하루가 통째로 비었다.`,
    opts: [
      { t: '실내 배팅 연습을 한다', d: '쉬는 날도 가만있지 않는다', chips: ['컨택 ↑', '파워 ↑'], risk: '안전', run(p, ctx) { addStat(p, p.position === 'pitcher' ? 'control' : 'contact', 1); addStat(p, p.position === 'pitcher' ? 'break' : 'power', 1); p.fatigue = clamp(p.fatigue + 2, 0, 100); return '빈 실내 구장에서 새벽까지 공을 만졌다. (능력치 +1 · +1)'; } },
      { t: '몸을 쉬게 한다', d: '회복의 하루', chips: ['피로 ↓', '컨디션 ↑'], risk: '안전', run(p, ctx) { p.fatigue = clamp(p.fatigue - 10, 0, 100); p.condition = clamp(p.condition + 8, 0, 100); return '잠만 잤다. 다음 날 몸이 새것 같았다. (피로 -10 · 컨디션 +8)'; } },
      { t: '상대 팀 영상 분석', d: '데이터로 읽는다', chips: ['선구안/위기관리 ↑', '감독 신뢰 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, p.position === 'pitcher' ? 'command' : 'eye', 1); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return '상대 투수·타자의 습관을 노트에 정리했다. (감독 신뢰 +2)'; } }
    ]
  },
  {
    id: 'ace', icon: '⚔️', tag: '후반기', weight: 2, when: (p) => p.position !== 'pitcher',
    title: '상대 에이스 맞대결', text: (p) => `오늘 선발은 리그 최고의 에이스. 150km/h가 미트에 꽂히는 소리가 관중석까지 들린다.`,
    opts: [
      { t: '정면 승부를 건다', d: '첫 구부터 풀스윙', chips: ['타격 감각 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { addStat(p, 'power', 1); smod(ctx).batAvg += 0.012; if (chance(0.3)) { smod(ctx).batAvg -= 0.01; return '두 번의 풀스윙은 헛바람이었다. 그래도 배운 게 컸다. (타격 감각 보통)'; } return '에이스의 직구를 통째로 받아쳤다! 담장을 넘겼다. (타격 감각 ↑)'; } },
      { t: '컨택 우선으로 맞힌다', d: '짧은 스윙으로 공을 본다', chips: ['컨택 ↑', '안전'], risk: '안전', run(p, ctx) { addStat(p, 'contact', 2); smod(ctx).batAvg += 0.005; return '공을 끌어당겨 밀어쳤다. 2안타. (컨택 +2)'; } },
      { t: '스위치 타격으로 각을 바꾼다', d: '반대 타석에서 승부', chips: ['선구안 ↑', '출루 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, 'eye', 1); smod(ctx).bbRate += 0.01; return '반대 타석에서 공이 더 잘 보였다. 볼넷으로 출루했다. (선구안 +1 · 볼넷 ↑)'; } }
    ]
  },
  {
    id: 'pickoff', icon: '🎯', tag: '후반기', weight: 2, when: (p) => p.position !== 'batter',
    title: '상대 도루 견제', text: (p) => `1루 주자가 계속 큰 리드를 잡는다. 포수가 "견제 좀 해달라"고 사인을 보낸다.`,
    opts: [
      { t: '견제구로 묶는다', d: '빠른 견제와 슬라이드 스텝', chips: ['위기관리 ↑', 'ERA ↓'], risk: '안전', run(p, ctx) { addStat(p, 'command', 1); smod(ctx).pitEra -= 0.15; return '주자를 묶어 두니 경기가 쉬워졌다. (ERA ↓ · 위기관리 +1)'; } },
      { t: '배터리 미팅으로 흐름을 끊는다', d: '포수와 머리를 맞댄다', chips: ['위기관리 ↑', 'ERA ↓'], risk: '안전', run(p, ctx) { addStat(p, 'command', 2); smod(ctx).pitEra -= 0.1; return '포수와 사인을 바꿨다. 주자는 결국 잡혔다. (위기관리 +2)'; } },
      { t: '빠른 승부로 밀어붙인다', d: '배터리와 정면 승부', chips: ['구속 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { addStat(p, 'velo', 1); smod(ctx).k9Mul *= 1.05; if (chance(0.3)) { smod(ctx).pitEra += 0.25; return '도루를 허용한 뒤 후속 적시타를 맞았다. (ERA ↑)'; } return '주자가 뛰지 못할 만큼 빠른 공이 들어갔다. (탈삼진 ↑)'; } }
    ]
  },
  {
    id: 'ninth', icon: '🔥', tag: '후반기', weight: 2, when: (p) => p.position !== 'batter',
    title: '9회 등판 위기', text: (p) => `1점 차 리드, 9회. 감독이 당신에게 공을 건넨다. "네가 끝내라."`,
    opts: [
      { t: '포심으로 밀어붙인다', d: '최고 구속 정면 승부', chips: ['세이브 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { smod(ctx).wpBonus += 0.03; smod(ctx).mvpBonus += 4; if (chance(0.25)) { smod(ctx).pitEra += 0.2; return '높은 공이 통타당해 동점을 허용했다. (ERA ↑)'; } return '최고 구속 직구로 헛스윙 삼진! 주먹을 불끈 쥐었다. (승리 기여 ↑)'; } },
      { t: '변화구로 유인한다', d: '바깥쪽 낙차 큰 변화구', chips: ['변화구 ↑', '안전'], risk: '안전', run(p, ctx) { addStat(p, 'break', 2); smod(ctx).pitEra -= 0.2; return '낙차 큰 변화구에 방망이가 헛돌았다. (변화구 +2 · ERA ↓)'; } },
      { t: '만루를 채우고 다음 타자와 승부', d: '무리하지 않는 선택', chips: ['위기관리 ↑', '안전'], risk: '안전', run(p, ctx) { addStat(p, 'command', 2); smod(ctx).wpBonus += 0.02; return '한 점도 주지 않는 야구. 병살타로 이닝을 끝냈다! (위기관리 +2)'; } }
    ]
  },
  {
    id: 'inside', icon: '⚡', tag: '후반기', weight: 2, when: (p) => p.position !== 'pitcher',
    title: '몸쪽 위협구', text: (p) => `상대 투수의 공이 배트를 스치고 몸쪽으로 날아왔다. 관중석이 술렁인다.`,
    opts: [
      { t: '당당히 홈플레이트를 지킨다', d: '한 걸음도 물러서지 않는다', chips: ['사기 ↑', '인기 ↑'], risk: '밸런스', run(p, ctx) { p.morale = clamp(p.morale + 4, 0, 100); p.fame = clamp(p.fame + 4, 0, 100); addStat(p, 'clutch', 1); return '눈 하나 깜짝하지 않았다. 관중이 기립 박수를 보냈다. (사기 +4 · 인기 +4)'; } },
      { t: '루틴대로 다시 타석을 정리한다', d: '흔들리지 않는다', chips: ['클러치 ↑', '타격 감각 ↑'], risk: '안전', run(p, ctx) { addStat(p, 'clutch', 1); smod(ctx).batAvg += 0.004; return '심호흡 후 초구를 받아쳤다. 좌익선상 2루타! (클러치 +1)'; } },
      { t: '감독에게 항의를 요청한다', d: '팀을 위한 배려', chips: ['감독 신뢰 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); smod(ctx).teamWp += 0.006; return '감독이 주심에게 정당한 항의를 했다. 경고가 나왔지만 팀 사기가 올랐다. (신뢰 +3)'; } }
    ]
  },
  {
    id: 'rookierace', icon: '🌱', tag: '후반기', weight: 2, when: (p) => (p.phase === 'pro' || p.phase === 'minor') && p.age <= 24,
    title: '신인왕 레이스', text: (p) => `신인왕 경쟁이 뜨겁다. 기자들이 "기록을 의식하나요?"라고 묻는다.`,
    opts: [
      { t: '기록 욕심을 버리고 팀에 집중', d: '결과는 따라온다', chips: ['감독 신뢰 ↑', '안정'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); smod(ctx).growth += 1; return '타석에서 욕심을 덜어냈다. 오히려 성적이 좋아졌다. (성장 +1)'; } },
      { t: '전력을 다해 어필한다', d: '모든 경기에 올인', chips: ['신인왕 ↑', '피로 ↑'], risk: '하이리스크', run(p, ctx) { smod(ctx).share += 0.02; smod(ctx).mvpBonus += 8; p.fatigue = clamp(p.fatigue + 7, 0, 100); return '매 경기 미친 집중력으로 뛰었다. 신인왕 레이스 선두로 올라섰다. (신인왕 경쟁력 ↑)'; } }
    ]
  },
  {
    id: 'summer', icon: '☀️', tag: '후반기', weight: 2, when: (p) => true,
    title: '여름 체력 싸움', text: (p) => `한여름 더위가 시작됐다. 경기 후반마다 다리가 무겁다.`,
    opts: [
      { t: '특별 체력 프로그램', d: '코치와 함께 근력 보강', chips: ['스태미나 ↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, 'stamina', 2); p.fatigue = clamp(p.fatigue + 6, 0, 100); return '무거운 짐을 들기 시작했다. 다음 시즌을 위한 몸이 만들어졌다. (스태미나 +2)'; } },
      { t: '수면·식단을 완벽하게 관리', d: '회복에 올인', chips: ['피로 ↓', '컨디션 ↑'], risk: '안전', run(p, ctx) { p.condition = clamp(p.condition + 8, 0, 100); p.fatigue = clamp(p.fatigue - 8, 0, 100); return '잠과 영양으로 여름을 버텨 냈다. (피로 -8 · 컨디션 +8)'; } },
      { t: '선발 휴식 요청', d: '체력을 아낀다', chips: ['피로 ↓', '출전 ↓'], risk: '안전', run(p, ctx) { p.fatigue = clamp(p.fatigue - 12, 0, 100); smod(ctx).share -= 0.03; return '몇 경기를 쉬며 체력을 비축했다. (피로 -12 · 출전 비중 ↓)'; } }
    ]
  },
  {
    id: 'hometown', icon: '💌', tag: '후반기', weight: 2, when: (p) => p.fame >= 12,
    title: '고향 팬 사인회', text: (p) => `고향 야구장에서 팬 사인회가 열린다. 어린 팬들이 손수 만든 피켓을 들고 있다.`,
    opts: [
      { t: '사인회에 참석한다', d: '팬과의 약속', chips: ['인기 ↑', '피로 ↑'], risk: '안전', run(p, ctx) { p.fame = clamp(p.fame + 5, 0, 100); p.morale = clamp(p.morale + 4, 0, 100); p.fatigue = clamp(p.fatigue + 4, 0, 100); return '아이의 야구공에 정성껏 사인했다. 그 얼굴이 오래 남았다. (인기 +5 · 사기 +4)'; } },
      { t: '경기 준비를 우선한다', d: '다음 경기가 먼저', chips: ['감독 신뢰 ↑', '컨디션 ↑'], risk: '안전', run(p, ctx) { p.coachTrust = clamp(p.coachTrust + 3, 0, 99); p.condition = clamp(p.condition + 4, 0, 100); return '미리 영상 메시지로 인사했다. 감독은 "프로답다"고 했다. (신뢰 +3)'; } }
    ]
  },
  {
    id: 'barrelchange', icon: '🏏', tag: '전반기', weight: 2, when: (p) => p.position !== 'pitcher',
    title: '방망이·그립 변경', text: (p) => `배트가 묵직하게 느껴진다. 장비 담당자가 여러 방망이를 들고 왔다.`,
    opts: [
      { t: '무거운 방망이로 파워 승부', d: '한 번 더 세게', chips: ['파워 ↑', '컨택 ↓'], risk: '밸런스', run(p, ctx) { addStat(p, 'power', 2); addStat(p, 'contact', -1); smod(ctx).hrMul *= 1.05; return '타구가 한층 더 멀리 뻗었다. (파워 +2 · 컨택 -1)'; } },
      { t: '가벼운 방망이로 스피드 스윙', d: '배트 스피드를 높인다', chips: ['컨택 ↑', '주력 ↑'], risk: '안전', run(p, ctx) { addStat(p, 'contact', 2); addStat(p, 'speed', 1); smod(ctx).batAvg += 0.005; return '공이 배트에 얹히듯 맞았다. (컨택 +2 · 주력 +1)'; } },
      { t: '그립 테이프만 바꾼다', d: '손에 확 감기는 감각', chips: ['선구안 ↑', '출루 ↑'], risk: '안전', run(p, ctx) { addStat(p, 'eye', 1); smod(ctx).bbRate += 0.006; return '손목이 편해졌다. 공을 오래 보게 됐다. (선구안 +1)'; } }
    ]
  },
  {
    id: 'foreign', icon: '🌏', tag: '후반기', weight: 2, when: (p) => p.phase !== 'school',
    title: '경쟁자 합류', text: (p) => `구단이 새 선수를 영입했다. 같은 포지션이다. 라커룸 공기가 팽팽하다.`,
    opts: [
      { t: '정면 승부한다', d: '경쟁이 나를 키운다', chips: ['주력 능력치 ↑', '감독 신뢰 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, p.position === 'pitcher' ? 'velo' : 'power', 2); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return '불이 붙었다. 오늘도 누구보다 먼저 나왔다. (주력 능력치 +2)'; } },
      { t: '개인 훈련에 집중한다', d: '내 것만 본다', chips: ['제구/선구안 ↑', '피로 ↑'], risk: '안전', run(p, ctx) { addStat(p, p.position === 'pitcher' ? 'control' : 'eye', 2); p.fatigue = clamp(p.fatigue + 3, 0, 100); return '남들보다 일찍 나와 남들보다 늦게 들어갔다. (능력치 +2)'; } },
      { t: '먼저 다가가 친해진다', d: '경쟁도 같이 잘하는 법', chips: ['사기 ↑', '신뢰 ↑'], risk: '안전', run(p, ctx) { p.morale = clamp(p.morale + 4, 0, 100); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); return '금세 친구가 됐다. 서로 약점을 알려줬다. (사기 +4 · 신뢰 +2)'; } }
    ]
  },
  {
    id: 'teammeeting', icon: '🗣️', tag: '후반기', weight: 2, when: (p) => p.phase === 'pro' || p.phase === 'minor',
    title: '순위 싸움 팀 미팅', text: (p) => `불펜 미팅이 열렸다. 순위 경쟁이 치열하다. 감독이 선수들의 의견을 묻는다.`,
    opts: [
      { t: '공격적으로 가자고 말한다', d: '과감한 주루와 번트', chips: ['팀 승률 ↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { smod(ctx).teamWp += 0.02; p.fatigue = clamp(p.fatigue + 5, 0, 100); return '"적극적으로 뛰자!" 선수단이 한목소리로 답했다. (팀 승률 ↑)'; } },
      { t: '수비부터 다지자고 말한다', d: '실점을 줄이는 야구', chips: ['팀 승률 ↑', '감독 신뢰 ↑'], risk: '안전', run(p, ctx) { smod(ctx).teamWp += 0.014; p.coachTrust = clamp(p.coachTrust + 3, 0, 99); return '지키는 야구. 실점이 눈에 띄게 줄었다. (팀 승률 ↑)'; } },
      { t: '선수단 주도 미팅을 연다', d: '의견을 하나로 모은다', chips: ['사기 ↑', '팀 승률 ↑'], risk: '안전', run(p, ctx) { p.morale = clamp(p.morale + 5, 0, 100); smod(ctx).teamWp += 0.008; return '감독 없이 선수들끼리 머리를 맞댔다. 팀이 하나가 됐다. (사기 +5)'; } }
    ]
  },
  {
    id: 'pitchercall', icon: '🧤', tag: '전반기', weight: 2, when: (p) => p.position !== 'batter',
    title: '배터리 호흡 맞추기', text: (p) => `포수가 사인에 고민이 많다. "오늘 어떤 공으로 가고 싶어요?"`,
    opts: [
      { t: '포수 사인대로 던진다', d: '신뢰가 곧 제구', chips: ['위기관리 ↑', 'ERA ↓'], risk: '안전', run(p, ctx) { addStat(p, 'command', 2); smod(ctx).pitEra -= 0.15; return '포수와 눈이 마주쳤다. 원하는 곳에 정확히 꽂혔다. (위기관리 +2 · ERA ↓)'; } },
      { t: '내가 던지고 싶은 공을 요구한다', d: '구종 고집', chips: ['변화구 ↑', '하이리스크'], risk: '하이리스크', run(p, ctx) { addStat(p, 'break', 2); if (chance(0.3)) { smod(ctx).pitEra += 0.3; return '상대 타자에게 구종이 읽혔다. 장타를 맞았다. (ERA ↑)'; } return '내 공을 믿었다. 배트가 헛돌았다. (변화구 +2)'; } }
    ]
  },
  {
    id: 'stance', icon: '🎯', tag: '전반기', weight: 2, when: (p) => p.position !== 'pitcher' && (p.phase === 'school' || p.phase === 'college'),
    title: '타격폼 교정', text: (p) => `코치가 느린 화면을 돌려 봤다. "스윙 스타트가 한 박자 빠르다."`,
    opts: [
      { t: '코치와 함께 폼을 고친다', d: '한 박자 늦게 출발', chips: ['컨택 ↑', '감독 신뢰 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, 'contact', 2); p.coachTrust = clamp(p.coachTrust + 3, 0, 99); smod(ctx).batAvg += 0.004; return '공이 한참 더 오래 보이기 시작했다. (컨택 +2 · 신뢰 +3)'; } },
      { t: '내 스윙을 그대로 믿는다', d: '타격의 자존심', chips: ['파워 ↑', '사기 ↑'], risk: '안전', run(p, ctx) { addStat(p, 'power', 1); p.morale = clamp(p.morale + 4, 0, 100); return '고집은 언제나 나의 무기였다. 다음 경기에서 장타가 터졌다. (파워 +1 · 사기 +4)'; } }
    ]
  },
  {
    id: 'tomorrow', icon: '🌙', tag: '후반기', weight: 1, when: (p) => true,
    title: '야간 경기 후 수면 관리', text: (p) => `밤 늦게 끝난 경기. 자정이 넘었다. 다음 날도 경기가 있다.`,
    opts: [
      { t: '바로 잠자리에 든다', d: '회복 우선', chips: ['피로 ↓', '컨디션 ↑'], risk: '안전', run(p, ctx) { p.fatigue = clamp(p.fatigue - 8, 0, 100); p.condition = clamp(p.condition + 6, 0, 100); return '푹 잤다. 다음 날 몸이 가볍다. (피로 -8 · 컨디션 +6)'; } },
      { t: '경기 영상을 한 편 더 본다', d: '한 문제만 더', chips: ['선구안/위기관리 ↑', '피로 ↑'], risk: '밸런스', run(p, ctx) { addStat(p, p.position === 'pitcher' ? 'command' : 'eye', 1); p.fatigue = clamp(p.fatigue + 4, 0, 100); return '문제점을 하나 찾아냈다. 대신 잠은 짧아졌다. (능력치 +1 · 피로 +4)'; } }
    ]
  }
];
function seasonMomentPool(p, ctx) { return SEASON_MOMENTS.filter(e => !e.when || e.when(p, ctx || {})); }
function pickSeasonMoments(p, ctx) {
  const used = new Set((state && state.lastMomentIds) || []);
  const all = seasonMomentPool(p, ctx);
  const pool1 = all.filter(e => !used.has(e.id));
  const p1 = pool1.length ? pool1 : all;
  const first = weightedPick(p1, e => e.weight || 1);
  const pool2 = all.filter(e => e.id !== first.id && !used.has(e.id));
  const p2 = pool2.length ? pool2 : all.filter(e => e.id !== first.id);
  const second = p2.length ? weightedPick(p2, e => e.weight || 1) : first;
  return [first, second];
}
function autoSeasonOptIdx(p, ev) {
  let best = 0, bs = -1e9;
  (ev.opts || []).forEach((o, i) => {
    let s = Math.random() * 1.2;
    if (o.risk === '안전') s += 0.8;
    if (o.risk === '하이리스크') s -= 0.5;
    if (s > bs) { bs = s; best = i; }
  });
  return best;
}
function applySeasonMomentOpt(p, ctx, ev, optIdx) {
  const opt = (ev.opts || [])[optIdx] || (ev.opts || [])[0];
  if (!opt) return null;
  let text = '';
  try { text = String(opt.run(p, ctx) || ''); } catch (e) { text = ''; }
  if (state.god && state.god.injuryImmune) { p.fatigue = 0; p.condition = 100; p.injuryNote = ''; }
  p.overall = calcOvr(p); p.peakOvr = Math.max(p.peakOvr, p.overall || 0);
  const rec = { id: ev.id, title: ev.title, tag: ev.tag, icon: ev.icon, optTitle: opt.t, optIdx, chips: opt.chips || [], risk: opt.risk || '', text };
  if (!ctx.picks) ctx.picks = [];
  ctx.picks.push(rec);
  return rec;
}
/* ---------- 결승 승부처 (한국시리즈 · 월드시리즈 · 고교/대학 결승) ---------- */
const CLIMAX_SIT_BAT = [
  { place: '9회말', bases: [1, 1, 0], outs: 2, my: 3, opp: 4, sit: '9회말 2사 1·2루. 1점 차로 뒤지고 있다. 한 방이면 시리즈가 뒤집힌다.' },
  { place: '연장 10회말', bases: [1, 1, 1], outs: 2, my: 4, opp: 5, sit: '연장 10회말 2사 만루. 끝내기 한 방이면 모든 것이 끝난다.' },
  { place: '8회말', bases: [1, 0, 1], outs: 1, my: 4, opp: 4, sit: '8회말 1사 1·3루. 동점 주자가 홈 바로 앞에 있다.' }
];
const CLIMAX_SIT_PIT = [
  { place: '9회초', bases: [1, 1, 0], outs: 2, my: 4, opp: 3, sit: '9회초 2사 2·3루. 1점 차 리드. 마지막 아웃카운트 하나면 우승이다.' },
  { place: '9회초', bases: [1, 1, 1], outs: 2, my: 4, opp: 3, sit: '9회초 2사 만루. 1점 차 리드, 여기서 막아야 이긴다.' },
  { place: '8회초', bases: [0, 1, 1], outs: 2, my: 4, opp: 4, sit: '8회초 2사 1·3루. 동점을 허용하면 흐름이 넘어간다.' }
];
const CLIMAX_OPTS = {
  bat: [
    { t: '초구부터 힘껏 돌린다', d: '파워 승부', chips: ['파워 승부', '하이리스크'], risk: '하이리스크', stat: 'power' },
    { t: '공을 오래 보고 골라낸다', d: '선구안 승부', chips: ['출루 집중', '안전'], risk: '안전', stat: 'eye' },
    { t: '배트를 짧게 잡고 컨택', d: '컨택 승부', chips: ['균형', '컨택'], risk: '밸런스', stat: 'contact' }
  ],
  pit: [
    { t: '포심으로 정면 승부', d: '구속 승부', chips: ['구속 승부', '하이리스크'], risk: '하이리스크', stat: 'velo' },
    { t: '바깥쪽 변화구로 유인', d: '변화구 승부', chips: ['변화구', '안전'], risk: '안전', stat: 'break' },
    { t: '몸쪽 꽉 찬 공으로 압박', d: '제구 승부', chips: ['제구', '밸런스'], risk: '밸런스', stat: 'control' },
    { t: '만루를 채우고 다음 타자와 승부', d: '위기관리', chips: ['위기관리', '안전'], risk: '안전', stat: 'command' }
  ]
};
const CLIMAX_TEXT = {
  bat: {
    3: { out: '극적인 역전 홈런!!', fx: '공이 관중석으로 사라졌다! 전광판이 환호로 뒤집혔다 — 역사에 남을 한 방이다!', tag: '역사에 남을 한 방!' },
    2: { out: '결승 적시타!', fx: '좌중간을 가르는 깔끔한 안타 — 주자가 홈을 밟았다!', tag: '우승을 부르는 한 방' },
    1: { out: '잘 맞았지만… 중견수 정면', fx: '타구가 정확히 중견수 글러브로 빨려 들어갔다.', tag: '아쉬운 한 점 차' },
    0: { out: '헛스윙 삼진…', fx: '고개를 숙였다. 다음 시즌을 기약한다.', tag: '뼈아픈 삼진' }
  },
  pit: {
    3: { out: '삼진!! 마지막 아웃카운트!', fx: '주먹을 불끈 쥐었다. 완벽한 마지막 승부였다!', tag: '역사에 남을 한 방!' },
    2: { out: '범타 처리! 위기 탈출', fx: '유격수 정면 땅볼 — 더블플레이로 이닝 종료!', tag: '우승을 부르는 공' },
    1: { out: '볼넷 — 아쉬운 실점', fx: '아슬아슬한 공이 볼로 판정됐다. 흐름이 흔들렸다.', tag: '아쉬운 한 점' },
    0: { out: '담장을 넘겼다… 역전 홈런', fx: '공이 관중석으로 사라졌다. 관중이 침묵했다.', tag: '뼈아픈 역전' }
  }
};
const CLIMAX_WIN_BONUS = [-0.22, -0.05, 0.16, 0.3];
const CLIMAX_MVP_BONUS = [-0.12, 0, 0.1, 0.25];
function makeClimax(p, ctx, info) {
  /* info: { name: '한국시리즈' | '월드시리즈' | '고교 대회 결승' …, opp, pro } */
  const side = p.position === 'two' ? (chance(0.5) ? 'bat' : 'pit') : p.position === 'pitcher' ? 'pit' : 'bat';
  const list = side === 'bat' ? CLIMAX_SIT_BAT : CLIMAX_SIT_PIT;
  const sc = pick(list);
  const place = info.pro ? `${info.name} 7차전` : `${info.name}`;
  return {
    side, place, sit: sc.sit, bases: sc.bases.slice(), outs: sc.outs,
    score: [sc.my, sc.opp], inning: sc.place.split(' ')[0], opp: info.opp || '', name: info.name || '결승', pro: !!info.pro,
    opts: CLIMAX_OPTS[side].map(o => Object.assign({}, o))
  };
}
function scoreClimaxChoice(p, ctx, cl, optIdx) {
  const opt = (cl.opts || [])[optIdx] || (cl.opts || [])[0];
  const statV = getStat(p, opt.stat);
  const clutchStat = cl.side === 'bat' ? p.bat.clutch : p.pit.command;
  const riskMod = opt.risk === '하이리스크' ? 8 : opt.risk === '밸런스' ? 2 : 0;
  const score = (statV - ctx.par) * 1.8 + (clutchStat - ctx.par) * 0.5 + rnd(-26, 26) + (p.condition - 60) * 0.15 + riskMod;
  const tier = score >= 30 ? 3 : score >= 6 ? 2 : score >= -16 ? 1 : 0;
  const T = CLIMAX_TEXT[cl.side][tier];
  return { tier, out: T.out, fx: T.fx, tag: T.tag, choice: opt.t, side: cl.side, stat: opt.stat, chips: opt.chips || [], winBonus: CLIMAX_WIN_BONUS[tier], mvpBonus: CLIMAX_MVP_BONUS[tier], place: cl.place, sit: cl.sit };
}

function campOptions(p) {
  const opts = [];
  if (p.position !== 'pitcher') {
    opts.push({ id: 'camp_bat', title: '⚾ 타격 집중 캠프', desc: '컨택 · 파워 · 선구안 성장', keys: ['contact', 'power', 'eye'], text: '스프링캠프 내내 배팅 케이지를 드나들었다. 방망이의 궤도가 달라졌다.' });
    opts.push({ id: 'camp_speed', title: '🧤 주루·수비 캠프', desc: '주력 · 수비 · 클러치 성장', keys: ['speed', 'field', 'clutch'], text: '수비 드릴과 주루 훈련을 반복했다. 그라운드가 좁게 느껴진다.' });
  }
  if (p.position !== 'batter') {
    opts.push({ id: 'camp_ctrl', title: '🎯 제구 캠프', desc: '제구 · 위기관리 성장', keys: ['control', 'command'], text: '코치가 잡아준 폼으로 하루 종일 스트라이크존을 두드렸다.' });
    opts.push({ id: 'camp_stuff', title: '⚾ 구속·구종 캠프', desc: '구속 · 변화구 · 무브먼트 성장', keys: ['velo', 'break', 'movement'], text: '새 구종을 손에 익혔다. 타자들이 타이밍을 못 잡는다.' });
  }
  opts.push({ id: 'camp_body', title: '🏋️ 몸 만들기 캠프', desc: '피로 -15 · 컨디션 +12 · 스태미나 보강', keys: ['stamina'], text: '체계적으로 몸을 만들었다. 시즌을 버틸 체력이 붙었다.' });
  return opts;
}

const CLUTCH_BAT = [
  { place: '9회말', sit: '9회말 2사 만루, 1점 차로 뒤지고 있다. 끝내기 한 방이면 영웅, 범타면 패배다.' },
  { place: '8회초', sit: '8회초 1사 2·3루, 1점 차 리드. 한 점의 여유가 절실하다.' },
  { place: '연장 10회말', sit: '연장 10회말 무사 1루. 끝내기 한 방의 기회, 주자도 뛸 수 있다.' },
  { place: '7회말', sit: '7회말 2사 2루, 동점 주자가 스코어링 포지션에 있다.' }
];
const CLUTCH_PIT = [
  { place: '9회초', sit: '9회초 2사 2·3루, 1점 차 리드. 세이브가 걸린 승부다.' },
  { place: '8회초', sit: '8회초 2사 만루, 동점. 여기서 막아야 이긴다.' },
  { place: '7회말', sit: '7회 1사 1·2루, 1점 차 리드. 불이 옮겨붙기 전에 꺼야 한다.' }
];
function makeClutch(p) {
  const side = p.position === 'two' ? (chance(0.5) ? 'bat' : 'pit') : p.position === 'pitcher' ? 'pit' : 'bat';
  if (side === 'bat') {
    const sc = pick(CLUTCH_BAT);
    return {
      side: 'bat', place: sc.place, sit: sc.sit,
      opts: [
        { t: '초구부터 힘껏 돌린다', d: '파워 승부', stat: 'power' },
        { t: '공을 오래 보고 골라낸다', d: '선구안 승부', stat: 'eye' },
        { t: '배트를 짧게 잡고 컨택', d: '컨택 승부', stat: 'contact' }
      ]
    };
  }
  const sc = pick(CLUTCH_PIT);
  return {
    side: 'pit', place: sc.place, sit: sc.sit,
    opts: [
      { t: '포심으로 정면 승부', d: '구속 승부', stat: 'velo' },
      { t: '바깥쪽 변화구로 유인', d: '변화구 승부', stat: 'break' },
      { t: '몸쪽 꽉 찬 공으로 압박', d: '제구 승부', stat: 'control' },
      { t: '만루를 채우고 다음 타자와 승부', d: '위기관리', stat: 'command' }
    ]
  };
}
const CLUTCH_TEXT = {
  bat: {
    3: { out: '극적인 역전 홈런!!', cls: 'great', fx: '전광판이 환호로 뒤집혔다. 역사에 남을 한 방이다!' },
    2: { out: '결승 적시타!', cls: 'ok', fx: '좌중간을 가르는 깔끔한 안타. 주자가 홈을 밟았다!' },
    1: { out: '잘 맞았지만… 중견수 정면', cls: 'bad', fx: '타구가 정확히 중견수 글러브로 빨려 들어갔다.' },
    0: { out: '헛스윙 삼진…', cls: 'awful', fx: '고개를 숙였다. 다음 기회를 기약한다.' }
  },
  pit: {
    3: { out: '삼진!! 위기 탈출', cls: 'great', fx: '주먹을 불끈 쥐었다. 완벽한 승부였다!' },
    2: { out: '범타 처리! 위기 탈출', cls: 'ok', fx: '유격수 정면 땅볼 — 더블플레이로 이닝 종료!' },
    1: { out: '볼넷 — 밀어내기 실점', cls: 'bad', fx: '아슬아슬한 공이 볼로 판정됐다. 한 점을 내줬다.' },
    0: { out: '담장을 넘겼다… 역전 스리런', cls: 'awful', fx: '공이 관중석으로 사라졌다. 관중이 침묵했다.' }
  }
};
function clutchLines(side, opt, tier) {
  const fillers = side === 'bat'
    ? ['초구 148km/h — 스트라이크!', '2구 바깥쪽 슬라이더 — 파울!', '3구 몸쪽 빠른 공 — 볼.', '풀카운트, 전광판이 숨을 죽인다...']
    : ['초구 포심 150km/h — 스트라이크!', '2구 바깥쪽 변화구 — 헛스윙!', '3구 몸쪽 공 — 볼.', '투 스트라이크, 관중이 모두 일어섰다...'];
  const chosen = fillers.slice(0, 3 + (tier >= 2 ? 1 : 0));
  return chosen;
}

function roleLabel(share) {
  if (share >= 0.9) return '핵심 선수';
  if (share >= 0.75) return '주전 선수';
  if (share >= 0.58) return '준주전';
  if (share >= 0.42) return '백업 경쟁';
  return '벤치 멤버';
}
const MLB_MINOR_LEVELS = ['루키리그', '싱글A', '더블A', '트리플A'];
const MLB_MINOR_NEED = [59, 64, 69, 74];
function tryPromote(p, cfg, ovr, r) {
  if (p.league === 'KBO') {
    // 퓨처스리그 → 1군 (v5.1: OVR이 압도적이면 사실상 확정 콜업)
    const t = 57;
    const excess = ovr - t;
    if (excess < 0) return false;
    const prob = excess >= 15 ? 0.97 : excess >= 8 ? 0.85 : clamp(0.35 + excess * 0.03 + (p.coachTrust - 50) * 0.004, 0.15, 0.85);
    if (chance(prob)) {
      p.phase = 'pro'; p.levelName = '1군'; p.contract = Math.max(2, p.contract); p.rookieFlag = true; p.yearsAtTeam = 0;
      r.promotedTo = 'KBO 1군';
      r.promoteNote = excess >= 15
        ? `${p.team} 1군 전격 콜업! 퓨처스리그를 압도한 기량으로 곧바로 1군 무대에 섰다.`
        : `${p.team} 1군 콜업! 퓨처스리그에서의 활약을 인정받았다.`;
      news(`📣 ${p.name}, ${p.team} 1군 콜업!`, 'news');
      story(`${p.year}년, ${p.team} 1군에 콜업됐다.`);
      return true;
    }
    return false;
  }
  // MLB 마이너리그: 루키 → 싱글A → 더블A → 트리플A → MLB
  if (p.level >= 4) return false;
  const need = MLB_MINOR_NEED[p.level] || 74;
  const excess = ovr - need;
  if (excess < 0) return false;
  // v5.1 — 압도적 OVR은 다단계 점프 승격 (예: OVR 90+ → 트리플A/메이저리그 직행)
  let jump = 1;
  if (excess >= 20) jump = 3; else if (excess >= 10) jump = 2;
  if (ovr >= 90) jump = Math.max(jump, 3);
  const target = Math.min(4, p.level + jump);
  const prob = excess >= 15 ? 0.96 : excess >= 8 ? 0.84 : clamp(0.38 + excess * 0.03 + (p.coachTrust - 50) * 0.004, 0.15, 0.85);
  if (!chance(prob)) return false;
  if (target >= 4) {
    p.phase = 'pro'; p.level = 4; p.levelName = '메이저리그'; p.rookieFlag = true;
    r.promotedTo = '메이저리그';
    r.promoteNote = jump >= 2
      ? `마이너리그를 단숨에 건너뛰어 메이저리그 콜업! 꿈의 무대가 눈앞에 있다.`
      : '트리플A에서의 활약 끝에 메이저리그 콜업을 받았다! 꿈의 무대다.';
    news(`📣 ${p.name}, 메이저리그 콜업!`, 'news');
    story(`${p.year}년, 마침내 메이저리그 무대에 섰다.`);
  } else {
    const from = p.levelName || MLB_MINOR_LEVELS[p.level] || '마이너리그';
    p.level = target; p.levelName = MLB_MINOR_LEVELS[target];
    r.promotedTo = p.levelName;
    r.promoteNote = jump >= 2
      ? `${from}를 압도한 기량으로 ${p.levelName}까지 단번에 승격했다!`
      : `좋은 성적을 인정받아 ${p.levelName}로 승격했다.`;
    news(`📣 ${p.name}, ${p.levelName} 승격!`, 'news');
  }
  return true;
}

/* ================= post-season decisions (v5.1 — 드래프트 지명 리빌 + 계약서 서명 원자적 처리) ================= */
const SCOUT_LINES_KBO = {
  top: ['전체 1순위감입니다. 즉시 전력감으로 손색없는 재능이에요.', '이번 드래프트 최고의 선수. 우리 구단이 반드시 데려갑니다.'],
  r1: ['1라운드 감입니다. 기본기와 스피드가 프로에서도 통합니다.', '5툴에 가까운 재능입니다. 1군에서 바로 쓸 수 있어요.'],
  mid: ['2~4라운드에서 욕심낼 만한 자원입니다. 강점이 하나는 확실해요.', '성장 속도가 좋습니다. 몇 년만 다듬으면 1군 전력감이에요.'],
  late: ['하위 라운드지만 가능성은 충분합니다. 우리가 키워 보겠습니다.', '육성 자원으로 뽑았어요. 몸만 잘 만들면 쓸 만한 선수입니다.']
};
const SCOUT_LINES_MLB = {
  top: ['이 나이대 최고의 국제 유망주 중 하나로 봤습니다. 계약금이 아깝지 않아요.', '아카데미에서 주목받던 그 선수. 5툴 바깥의 재능입니다.'],
  mid: ['국제 계약으로 잡을 만한 가치가 충분한 선수입니다.', '장기적으로 수련시키면 메이저리그 무대를 밟을 수 있어요.'],
  late: ['스카우트들이 주의 깊게 지켜본 선수입니다. 가능성을 샀습니다.', '작은 계약이지만, 루키리그에서 증명하면 길이 열립니다.']
};
function kboRoundLabel(r) { return r === 1 ? '1차 지명' : '2차 지명'; }
function rollDraftOffer(kind, p, r) {
  if (kind === 'kbo') {
    const rbat = r && r.b ? (r.b.avg - 0.25) * 40 + r.b.hr * 0.15 : 0;
    const rpit = r && r.q ? (4.5 - r.q.era) * 3 + r.q.so * 0.03 : 0;
    const perfBonus = Math.round(rbat + rpit);
    const score = p.overall + rnd(-3, 5) + perfBonus + Math.round((p.scout || 0) * 0.5);
    if (score < 50) return { kind: 'kbo', fail: true, year: p.year };
    const round = clamp(9 - Math.floor((score - 50) / 5) + rnd(-1, 1), 1, 10);
    const pickInRound = (round === 1 && score >= 100) ? 1 : rnd(1, 10);
    const overallPick = (round - 1) * 10 + pickInRound;
    const team = pick(KBO_TEAMS)[0];
    const salary = 3000 + (10 - round) * 900 + rnd(0, 500);
    const signingBonus = round === 1 ? rnd(40, 150) * 100 : round <= 3 ? rnd(10, 40) * 100 : rnd(3, 12) * 100;
    const scoutLine = pick(round === 1 ? (overallPick === 1 ? SCOUT_LINES_KBO.top : SCOUT_LINES_KBO.r1) : round <= 4 ? SCOUT_LINES_KBO.mid : SCOUT_LINES_KBO.late);
    return { kind: 'kbo', fail: false, year: p.year, team, round, pickInRound, overallPick, roundLabel: kboRoundLabel(round), salary, signingBonus, years: 4, scoutLine, score };
  }
  // MLB 국제 계약 오퍼
  const score = p.overall + rnd(-6, 12) + Math.round((p.scout || 0) * 0.5);
  if (score < 68) return { kind: 'mlb', fail: true, year: p.year };
  const team = pick(MLB_TEAMS)[0];
  const salary = rnd(30, 220) * 1000;
  const scoutLine = pick(score >= 86 ? SCOUT_LINES_MLB.top : score >= 76 ? SCOUT_LINES_MLB.mid : SCOUT_LINES_MLB.late);
  return { kind: 'mlb', fail: false, year: p.year, team, salary, years: 3, levelName: '루키리그', scoutLine, score };
}
/* v5.1 — 드래프트 지명 중계(리빌) 화면 상태 (저장되지 않는 연출용) */
let draftReveal = null;
let draftRevealTimer = null;
function clearDraftRevealTimer() { if (draftRevealTimer) { clearTimeout(draftRevealTimer); draftRevealTimer = null; } }
function closeDraftReveal() { clearDraftRevealTimer(); draftReveal = null; }
function chooseRouteOffer(kind) {
  const p = state.p, r = state.result;
  if (!r || !r.needRoute) return;
  // 같은 해 오퍼는 state.draftOffer 에 고정 — 무한 리롤 방지. 다시 누르면 계약서로 곧장 재오픈.
  if (state.draftOffer && state.draftOffer.kind === kind && state.draftOffer.year === p.year) {
    if (state.draftOffer.fail) { applyDraftFail(kind); return; }
    openOfferContract();
    return;
  }
  state.draftOffer = rollDraftOffer(kind, p, r);
  save();
  draftReveal = { offer: state.draftOffer, stage: 'roll' };
  decisionOpen = false;
  renderFlow();
  clearDraftRevealTimer();
  if (typeof setTimeout === 'function') {
    draftRevealTimer = setTimeout(() => {
      draftRevealTimer = null;
      if (draftReveal && draftReveal.stage === 'roll') { draftReveal.stage = 'reveal'; renderFlow(); }
    }, 1900);
  }
}
function draftRevealSkip() {
  clearDraftRevealTimer();
  if (draftReveal) { draftReveal.stage = 'reveal'; renderFlow(); }
  else if (state && state.draftOffer) openOfferContract();
}
function applyDraftFail(kind) {
  const r = state && state.result; if (!r) return;
  if (kind === 'kbo') { r.routeOutcome = '아쉽게도 이번 KBO 신인 드래프트에서 지명을 받지 못했습니다.'; r.routeFallback = ['college', 'indie']; r.routeFail = true; }
  else { r.routeOutcome = '해외 구단과의 계약 협상이 결렬됐습니다. 다른 길을 선택해 주세요.'; r.routeFallback = ['kbo', 'college', 'indie']; r.routeFail = true; }
  closeDraftReveal();
  decisionOpen = true;
  save(); renderGame(); renderFlow();
}
function draftRevealFail() { if (state && state.draftOffer) applyDraftFail(state.draftOffer.kind); }
function openOfferContract() {
  const o = state && state.draftOffer; if (!o || o.fail) return;
  const p = state.p, name = p.name;
  closeDraftReveal();
  if (o.kind === 'kbo') {
    openContractSign({
      title: `${o.team} 입단 계약`, kicker: `${o.year} KBO 신인 드래프트 · 입단 계약서`, seal: `${o.round}R`, team: o.team,
      chips: [`${o.round}R 전체 ${o.overallPick}순위`, o.roundLabel, `${o.years}년`, `연봉 ${moneyText(p, o.salary)}`, `계약금 ${moneyText(p, o.signingBonus)}`],
      quote: o.scoutLine, quoteBy: '스카우트 한줄평', signerName: name,
      sub: `${o.team}, ${name} 선수를 제 ${o.round}라운드 전체 ${o.overallPick}순위(${o.roundLabel})에 지명! ${o.years}년 · 연봉 ${moneyText(p, o.salary)} · 계약금 ${moneyText(p, o.signingBonus)}으로 퓨처스리그에서 프로 커리어를 시작합니다.`,
      onSigned: () => applyKboContract(o)
    });
  } else {
    openContractSign({
      title: `${o.team} 국제 계약`, kicker: `${o.year} MLB 국제 계약 · 입단 계약서`, seal: 'MLB', team: o.team,
      chips: [`계약금 ${usdText(o.salary)}`, `${o.years}년`, o.levelName || '루키리그'],
      quote: o.scoutLine, quoteBy: '국제 스카우트 한줄평', signerName: name,
      sub: `${o.team}과 국제 계약을 맺고 ${o.levelName || '루키리그'}에 입단합니다. 계약금 ${usdText(o.salary)}. 메이저리그를 향한 도전이 시작됩니다.`,
      onSigned: () => applyMlbContract(o)
    });
  }
}
function applyKboContract(o) {
  const p = state.p, r = state.result;
  p.phase = 'minor'; p.league = 'KBO'; p.team = o.team; p.level = 0; p.levelName = '퓨처스리그';
  p.yearsAtTeam = 0; p.contract = o.years; p.salary = o.salary; p.signingBonus = o.signingBonus; p.training = 2;
  r.needRoute = false;
  r.routeOutcome = `${o.team}, ${p.name} 선수를 제 ${o.round}라운드 전체 ${o.overallPick}순위(${o.roundLabel})에 지명! ${o.years}년 · 연봉 ${moneyText(p, o.salary)} · 계약금 ${moneyText(p, o.signingBonus)}으로 퓨처스리그에서 프로 커리어를 시작합니다.`;
  news(`⚾ ${o.year} KBO 신인 드래프트: ${p.name}, ${o.round}R 전체 ${o.overallPick}순위(${o.roundLabel}) ${o.team} 지명!`, 'news');
  story(`${o.year}년 KBO 신인 드래프트 제 ${o.round}라운드 전체 ${o.overallPick}순위로 ${o.team}에 지명됐다.`);
  state.draftOffer = null;
  afterDecision();
}
function applyMlbContract(o) {
  const p = state.p, r = state.result;
  p.phase = 'minor'; p.league = 'MLB'; p.team = o.team; p.level = 0; p.levelName = o.levelName || '루키리그';
  p.contract = o.years; p.salary = o.salary; p.yearsAtTeam = 0; p.training = 2;
  r.needRoute = false;
  r.routeOutcome = `${o.team}과 국제 계약을 맺고 ${p.levelName}에 입단했습니다. 계약금 ${usdText(o.salary)}. 메이저리그를 향한 도전이 시작됩니다.`;
  news(`🇺🇸 ${p.name}, ${o.team}와 국제 계약! ${p.levelName}부터 시작한다`, 'news');
  story(`${o.year}년, ${o.team}과 계약하고 ${p.levelName}에 입단했다.`);
  state.draftOffer = null;
  afterDecision();
}
function resolveRoute(route) {
  const p = state.p, r = state.result; if (!r || !r.needRoute) return;
  if (route === 'kbo' || route === 'mlb') { chooseRouteOffer(route); return; }
  if (route === 'college') {
    p.phase = 'college'; p.league = '대학'; p.collegeYear = 1; p.team = pick(COLLEGES); p.training = 2;
    p.coachTrust = clamp(p.coachTrust + 5, 0, 99);
    p.fatigue = clamp(p.fatigue - 20, 0, 100); p.condition = clamp(p.condition + 10, 0, 100);
    r.needRoute = false;
    r.routeOutcome = `${p.team} 야구부에 진학했습니다. 대학 리그에서 성장한 뒤 프로 드래프트에 다시 도전합니다.`;
    news(`${p.team}에 진학했다. 대학 무대에서 프로 지명을 준비한다.`, 'news');
    story(`${p.year}년, ${p.team}에 진학했다.`);
  } else if (route === 'indie') {
    p.phase = 'indie'; p.league = '독립리그'; p.team = INDIE_TEAM; p.levelName = '독립리그'; p.contract = 1; p.salary = 1200;
    p.training = 2;
    r.needRoute = false;
    r.routeOutcome = '독립리그에 입단했습니다. 스카우트의 눈에 들 때까지, 여기서 다시 증명하고 프로 무대를 노립니다.';
    news('독립리그에 입단해 다시 기회를 노린다.', 'news');
    story(`${p.year}년, 독립리그에 입단해 마지막 불꽃을 지폈다.`);
  }
  afterDecision();
}
function chooseFA(i) {
  const p = state.p, r = state.result; if (!r || !r.fa) return;
  const o = r.faOffers && r.faOffers[i]; if (!o) return;
  openContractSign({
    title: `${o.team} FA 계약`, kicker: 'FA 계약서', seal: 'FA', team: o.team,
    chips: [`${o.years}년`, `연봉 ${moneyText(p, o.salary)}`, 'FA 계약'],
    quote: `${o.team} 단장: "당신이 우리 팀의 미래입니다. 환영합니다."`, quoteBy: '구단 관계자 한마디', signerName: p.name,
    sub: `${o.team}과 ${o.years}년 · 연봉 ${moneyText(p, o.salary)}에 계약합니다.`,
    onSigned: () => {
      p.team = o.team; p.contract = o.years; p.salary = o.salary; p.yearsAtTeam = 0;
      p.fatigue = clamp(p.fatigue - 10, 0, 100);
      r.fa = false; r.faOutcome = `${o.team}과 ${o.years}년 · 연봉 ${moneyText(p, o.salary)}에 계약했습니다.`;
      news(`${p.name}, ${o.team}과 ${o.years}년 계약 (연봉 ${moneyText(p, o.salary)})`, 'news');
      story(`${p.year}년, ${o.team}과 ${o.years}년 계약을 맺었다.`);
      afterDecision();
    }
  });
}
function makeFAOffers(p) {
  const pool = (p.league === 'MLB' ? MLB_TEAMS : KBO_TEAMS).map(t => t[0]).filter(t => t !== p.team);
  const others = shuffle(pool).slice(0, 2);
  const base = marketSalary(p);
  const maxY = p.age >= 35 ? 2 : p.age >= 33 ? 3 : 5;
  const ys = () => rnd(2, maxY);
  const list = [{ team: p.team, years: ys(), salary: Math.round(base * (1.0 + Math.random() * 0.08)) }];
  others.forEach(t => list.push({ team: t, years: ys(), salary: Math.round(base * (0.9 + Math.random() * 0.3)) }));
  return shuffle(list);
}
function makeTradeOffers(p) {
  const pool = (p.league === 'MLB' ? MLB_TEAMS : KBO_TEAMS).map(t => t[0]).filter(t => t !== p.team);
  return shuffle(pool).slice(0, 2).map(t => ({ team: t }));
}
function acceptTrade(team) {
  const p = state.p, r = state.result; if (!r || !r.trade) return;
  const old = p.team;
  const newSalary = Math.round((p.salary || 0) * 1.08);
  openContractSign({
    title: `${team} 트레이드`, kicker: '트레이드 합의서', seal: 'TRADE', team,
    chips: ['트레이드', `${old} → ${team}`, `연봉 ${moneyText(p, newSalary)}`],
    quote: `${team} 단장: "새 팀에서 다시 주전 경쟁을 시작합시다."`, quoteBy: '구단 관계자 한마디', signerName: p.name,
    sub: `${old}에서 ${team}(으)로 트레이드됩니다. 새 팀에서 다시 주전 경쟁을 시작해요.`,
    onSigned: () => {
      p.team = team; p.yearsAtTeam = 0; p.coachTrust = clamp(p.coachTrust + rnd(2, 8), 10, 99);
      p.salary = newSalary; p.fatigue = clamp(p.fatigue - 8, 0, 100);
      r.trade = false; r.tradeOutcome = `${old}에서 ${team}(으)로 트레이드됐습니다. 새 팀에서 다시 경쟁합니다.`;
      news(`🔄 ${p.name}, ${old} → ${team} 트레이드`, 'news');
      story(`${p.year}년, 트레이드로 ${old}에서 ${team}로 이적했다.`);
      afterDecision();
    }
  });
}
function declineTrade() {
  const r = state.result; if (!r || !r.trade) return;
  r.trade = false; r.tradeOutcome = '트레이드를 거절하고 현재 팀에 남기로 했습니다.';
  afterDecision();
}
function acceptPosting() {
  const p = state.p, r = state.result; if (!r || !r.posting) return;
  const team = pick(MLB_TEAMS)[0];
  const newSalary = Math.max(200000, Math.round(marketSalary({ ...p, league: 'MLB' })));
  const years = 3;
  const pMlb = { ...p, league: 'MLB' };
  openContractSign({
    title: `${team} 포스팅 계약`, kicker: 'MLB 포스팅 계약서', seal: 'POST', team,
    chips: [`${years}년`, `연봉 ${moneyText(pMlb, newSalary)}`, '트리플A'],
    quote: `${team} 단장: "트리플A에서 콜업을 기다리겠습니다."`, quoteBy: '구단 관계자 한마디', signerName: p.name,
    sub: `포스팅을 통해 ${team}과 계약! 트리플A에서 메이저리그 콜업을 노립니다.`,
    onSigned: () => {
      p.league = 'MLB'; p.phase = 'minor'; p.team = team; p.level = 3; p.levelName = '트리플A';
      p.contract = years; p.salary = newSalary; p.yearsAtTeam = 0; p.fatigue = clamp(p.fatigue - 10, 0, 100); p.training = 2;
      r.posting = false; r.postingOutcome = `포스팅을 통해 ${team}과 계약! 트리플A에서 메이저리그 콜업을 노립니다.`;
      news(`🇺🇸 포스팅 성공! ${p.name}, ${team}과 계약`, 'news');
      story(`${p.year}년, 포스팅으로 ${team}에 입단해 메이저리그 무대에 도전한다.`);
      afterDecision();
    }
  });
}
function declinePosting() {
  const r = state.result; if (!r || !r.posting) return;
  r.posting = false; r.postingOutcome = '팬들의 성원에 보답하겠습니다. KBO에 남기로 했습니다.';
  afterDecision();
}
function retireMore() {
  const r = state.result; if (!r || !r.retirePrompt) return;
  const p = state.p;
  r.retirePrompt = false; r.retireOutcome = '한 시즌 더! 불꽃 같은 마지막 시즌을 준비합니다.';
  p.phase = 'pro'; p.training = 2; p.condition = clamp(p.condition + 5, 20, 100);
  afterDecision();
}
function retireDeclare() {
  if (!state) return;
  const p = state.p; if (p.phase === 'retired') return;
  p.phase = 'retired'; p.retired = true;
  story(`${p.year}년, ${p.age}세에 유니폼을 벗었다.`);
  state.pending = null; state.ctx = null; decisionOpen = false;
  save(); renderGame(); renderEnding(); showScreen('ending');
}

const REACTION_POOL = [
  { kind: 'media', text: '{team}의 {name}, 시즌 {hr}홈런 폭발! 리그 홈런왕 경쟁에 뛰어들었다.' },
  { kind: 'media', text: '{name}, 타율 {avg} 기록! 올 시즌 최고의 타격감을 보여주고 있다.' },
  { kind: 'media', text: '{name}의 ERA {era}! 상대 타자들이 공략에 어려움을 겪고 있다.' },
  { kind: 'media', text: '{team}의 새로운 간판스타 {name}, 다음 시즌 연봉 대박 예감.' },
  { kind: 'media', text: 'MLB 스카우트가 주목하는 {name}, 해외 진출 가능성은?' },
  { kind: 'media', text: '{name}, 중요한 순간마다 해결사 역할! 감독의 믿음에 보답했다.' },
  { kind: 'fan', text: '감독님 제발 선발 좀요. 제 혈압이 먼저 선발 출전하겠습니다.' },
  { kind: 'fan', text: '{name} 오늘 미쳤다. 이 정도면 유니폼 하나 더 사야 한다.' },
  { kind: 'fan', text: '{hr}홈런 실화냐? 배트에 자석 달아 놓은 거 아니냐.' },
  { kind: 'fan', text: '우리 팀에 이런 선수가 있었다고? 이제부터 종신 계약 가자.' },
  { kind: 'fan', text: '야구는 결국 꾸준함이지. {name} 보면 느낀다.' },
  { kind: 'fan', text: '{name} 폼 보소. 오늘 경기 다시 보기 각이다.' }
];
function getCareerReaction(p, b, q) {
  const hrNow = b ? b.hr : (p.totals.hr || 0);
  const usable = REACTION_POOL.filter(t => {
    if (t.text.includes('{hr}') && hrNow < 8) return false;
    if (t.text.includes('{avg}') && !(b && b.avg >= 0.300)) return false;
    if (t.text.includes('{era}') && !(q && q.era <= 3.60)) return false;
    return true;
  });
  const tpl = usable[Math.floor(Math.random() * usable.length)] || REACTION_POOL[0];
  const vals = {
    name: p.name || '선수', team: p.team || '소속팀',
    hr: b ? b.hr : (p.totals.hr || 0),
    avg: b ? f3(b.avg) : (p.totals.ab ? f3(p.totals.h / p.totals.ab) : '—'),
    era: q ? q.era.toFixed(2) : (p.totals.ip ? (p.totals.er * 9 / p.totals.ip).toFixed(2) : '—')
  };
  return { kind: tpl.kind, text: tpl.text.replace(/\{(name|team|hr|avg|era)\}/g, (_, k) => String(vals[k])) };
}

const FAN_DRIPS = [
  '"오늘도 벤치에서 경기 분석 중… 분석만 MVP급."',
  '"이 선수 폼 올라왔는데요? 통장 잔고도 같이 올라가길."',
  '"감독님 제발 선발 좀요. 제 혈압이 먼저 선발 출전하겠습니다."',
  '"오늘 타율보다 팬들의 기대치가 더 높다."',
  '"저 선수가 우리 팀이라고요? 계약서 다시 확인해 주세요."',
  '"홈런 하나 쳤을 뿐인데 벌써 동상 위치 정하는 중."',
  '"FA 대박 나면 팬들에게 치킨 한 번 쏘는 거 맞죠?"',
  '"만장일치 MVP? 이건 그냥 야구계의 전설이다."'
];
function makeReactions(p, cfg, b, q, awards, team, champ, share) {
  const out = [];
  const nm = p.name;
  const perf = perfOf(b, q);
  const mega = awards.some(a => a.mega);
  const major = awards.some(a => a.n === '리그 MVP' || a.n === '사이영상' || a.n === '최동원상');
  if (mega) {
    out.push({ kind: 'media', text: `"[속보] ${nm}, 만장일치 MVP 수상… 역대급 시즌"` });
    out.push({ kind: 'fan', text: '커뮤니티: "이건 뭐 반박 불가네 ㅋㅋ 전원 1위"' });
  } else if (major) {
    out.push({ kind: 'media', text: `"${nm}, ${cfg.label} 최고의 선수로 우뚝" … 개인상 휩쓸어` });
    out.push({ kind: 'fan', text: '커뮤니티: "이 정도면 다음 시즌 연봉 두 배 각"' });
  } else if (awards.length) {
    const aw0 = String((awards[0] && (awards[0].n || awards[0])) || '').replace(/^[^\s]+\s/, '');
    out.push({ kind: 'media', text: `"${nm} ${aw0} 차지" — 해냈다!` });
    out.push({ kind: 'fan', text: '커뮤니티: "이제 이 선수 모르면 간첩이다"' });
  } else if (champ) {
    out.push({ kind: 'media', text: `"${p.team} 우승의 숨은 주역 ${nm}" — 묵묵히 제 몫을 해냈다` });
  } else if (perf >= 0.66) {
    out.push({ kind: 'media', text: `"${nm}, 주전 자리 굳힌 시즌" … 안정감을 보여줬다` });
    out.push({ kind: 'fan', text: '커뮤니티: "다음 시즌 수상 각인데?"' });
  } else if (perf >= 0.42) {
    out.push({ kind: 'media', text: `"${nm}, 무난한 시즌" … 가능성은 확인했다` });
    out.push({ kind: 'fan', text: '커뮤니티: "조금만 더 크면 진짜 스타 된다"' });
  } else {
    out.push({ kind: 'media', text: `"${nm}, 아쉬운 한 해" … 출전 기회가 관건` });
    out.push({ kind: 'fan', text: '커뮤니티: "이러다가 2군 레전드 되는 거 아냐? ㅠㅠ"' });
  }
  if (champ) out.push({ kind: 'fan', text: `"${p.team} 우승!! ${nm} 이름 영구 결번 가자"` });
  if (share < 0.4) out.push({ kind: 'fan', text: `"${nm} 왜 벤치에 앉혀놓는 거야? 감독 나와"` });
  if (share >= 0.9) out.push({ kind: 'media', text: `"${nm}, 이 팀의 얼굴" … 감독 "빼놓을 수 없는 선수"` });
  if (mega) out.push({ kind: 'fan', text: FAN_DRIPS[7] });
  else if (share < 0.4) out.push({ kind: 'fan', text: FAN_DRIPS[2] });
  else out.push({ kind: 'fan', text: pick(FAN_DRIPS.slice(0, 7)) });
  out.push(getCareerReaction(p, b, q));
  return out.slice(0, 5 + (champ ? 1 : 0));
}

function finalizeSeason() {
  const p = state.p, ctx = state.ctx;
  const mods = ctx.mods || {};
  const cfg = { key: ctx.key, label: ctx.label, games: ctx.games, par: ctx.par, baseAvg: ctx.baseAvg, baseSlg: ctx.baseSlg, baseEra: ctx.baseEra, pro: ctx.pro, teamStr: ctx.teamStr, mods };
  const share = seasonShare(p, cfg, ctx);
  const two = p.position === 'two';
  const pre = ctx.pre || null;            // v5.1 — 결승 승부처 전에 미리 시뮬레이션해 둔 정규시즌 결과
  const b = pre ? pre.b : (p.position !== 'pitcher' ? simBat(p, cfg, share * (two ? 0.9 : 1)) : null);
  const q = pre ? pre.q : (p.position !== 'batter' ? simPit(p, cfg, share * (two ? 0.9 : 1)) : null);
  const perf = pre ? pre.perf : perfOf(b, q);
  const team = pre ? Object.assign({}, pre.team, { champ: cfg.pro ? pre.team.champ : false }) : simTeam(p, cfg, share, perf);
  const godSeason = !!(state.god && (state.god.season || state.god.always));
  const prevOvr = p.overall;
  const yearNow = p.year, ageNow = p.age;
  const climax = ctx.climax || null;

  /* 신계 시즌: 정규 성적을 전설급으로 덮어쓰고 전승 우승 (아마추어 포함) */
  if (godSeason) {
    if (b) { b.avg = 0.412; b.h = Math.round(b.ab * 0.412); b.hr = 62; b.rbi = 158; b.sb = Math.max(b.sb, 40); b.r = 132; b.obp = 0.520; b.slg = 0.850; b.ops = 1.370; }
    if (q) { q.era = 1.21; q.w = 22; q.l = 1; q.so = 255; q.sv = Math.max(q.sv, 45); q.whip = 0.78; q.ip = Math.max(q.ip, 186); q.er = Math.round(q.era * q.ip / 9); }
    if (cfg.pro) { team.wins = Math.round(cfg.games * 0.69); team.wpct = 0.69; } else { team.wins = cfg.games; team.wpct = 1; }
    team.losses = cfg.games - team.wins; team.playoff = true; team.champ = true;
  }

  const awards = [];
  if (cfg.pro) {
    if (godSeason) {
      const ggN = cfg.key === 'MLB' ? '실버슬러거' : '골든글러브';
      const cyN = cfg.key === 'MLB' ? '사이영상' : '최동원상';
      const want = [];
      if (b) want.push(['타격왕', '🪶'], ['홈런왕', '💥'], ['타점왕', '🧾'], ['도루왕', '💨'], [ggN, '🧤'], ['올스타 선정', '⭐'], ['리그 MVP', '👑']);
      if (q) want.push(['평균자책점왕', '📉'], ['다승왕', '🅦'], ['탈삼진왕', '🔥'], ['세이브왕', '🔒'], [cyN, '🏆'], [ggN, '🧤'], ['올스타 선정', '⭐'], ['리그 MVP', '👑']);
      want.forEach(([n, icon]) => { if (!awards.some(a => a.n === n)) { awards.push({ n, icon, mega: false }); p.totals.awards++; } });
      awards.push({ n: '만장일치 MVP', icon: '👑', mega: true });
      p.totals.awards++; p.totals.ballon = (p.totals.ballon || 0) + 1;
      if (p.rookieFlag) awards.push({ n: '신인왕', icon: '🌱', mega: false });
      p.godSeasons = (p.godSeasons || 0) + 1;
      if (!state.god.always) state.god.season = false;
    } else {
      evaluateAwards(p, cfg, b, q, team, ctx.clutchMod).forEach(a => awards.push(a));
    }
    if (p.rookieFlag) p.rookieFlag = false;
  }
  let series = null;
  if (cfg.pro && team.playoff) {
    const poolS = (cfg.key === 'MLB' ? MLB_TEAMS : KBO_TEAMS).map(t => t[0]).filter(t => t !== p.team);
    const oppT = (pre && pre.opp) || pick(poolS);
    const opts = { winBonus: climax ? climax.winBonus || 0 : 0, mvpBonus: climax ? climax.mvpBonus || 0 : 0 };
    if (godSeason) {
      series = simulateSeries(cfg.teamStr, teamStrength(cfg.key === 'MLB' ? 'MLB' : 'KBO', oppT), p.overall, p.position !== 'pitcher', true, opts);
    } else if (climax) {
      /* v5.1 — 7차전 마지막 승부처는 플레이어의 '마지막 승부 수' 선택이 승패를 가른다 */
      series = simulateSeriesWithFinale(cfg.teamStr, teamStrength(cfg.key === 'MLB' ? 'MLB' : 'KBO', oppT), p.overall, p.position !== 'pitcher', (climax.tier || 0) >= 2, opts);
    } else {
      series = simulateSeries(cfg.teamStr, teamStrength(cfg.key === 'MLB' ? 'MLB' : 'KBO', oppT), p.overall, p.position !== 'pitcher', false, opts);
    }
    series.opp = oppT;
    series.name = cfg.key === 'MLB' ? '월드시리즈' : '한국시리즈';
    team.champ = series.winner === 'my';
  } else if (!cfg.pro && !godSeason) {
    /* 아마추어(고교·대학·독립) 결승: 승부처 선택이 우승을 가른다 (선택 없이 자동이면 확률대로) */
    if (climax) team.champ = (climax.tier || 0) >= 2;
    else if (pre) team.champ = team.playoff ? chance(clamp(0.16 + (cfg.teamStr - 0.5) * 1.4 + (p.overall - cfg.par) * 0.006 * share + (mods.seriesBonus || 0), 0.05, 0.55)) : false;
  }
  const champ = !!team.champ;
  let ceremony = '';
  let samsung = false;
  let nationalNote = '';
  if (champ) {
    const comp = compLabel(cfg.key);
    if (cfg.pro) p.totals.titles++;
    p.trophies.push(`${p.year} ${comp} 우승 (${p.team})`);
    story(`${p.year}년, ${p.team}와 함께 ${comp} 우승을 차지했다.`);
    ceremony = cfg.key === 'MLB'
      ? '월드시리즈 정상! "마지막 아웃카운트! 세계의 정상에 섰습니다!"'
      : cfg.key === 'KBO'
        ? '마지막 아웃카운트! 경기가 끝났습니다! 드디어 정상에 섰습니다! 이 순간을 위해 달려온 모든 시간이 오늘 보상받습니다!'
        : `${comp} 우승! 마지막 아웃카운트와 함께 ${p.team}이(가) 정상에 섰습니다!`;
  }
  if (awards.some(a => a.mega)) {
    ceremony = '모든 기자단의 선택이 한 사람에게 모였습니다. 만장일치! 올 시즌 최고의 선수, 그리고 야구의 새로운 전설! 명예의 전당이 기다립니다!';
  }
  if (cfg.pro && gr0(prevOvr) >= 80 && p.age <= 32 && (p.year - 2026) % 4 === 0) {
    const winP = clamp(0.22 + (prevOvr - 80) * 0.02, 0.1, 0.55);
    if (chance(winP)) {
      nationalNote = 'WBC 우승 — "대한민국이 세계 정상에 섭니다! 태극마크를 달고 만들어 낸 역사적인 순간! 이 선수의 이름을 기억하십시오!"';
      p.trophies.push(`${p.year} WBC 우승`);
      p.totals.natTitles = (p.totals.natTitles || 0) + 1;
      story(`${p.year}년 WBC 국가대표로 우승을 차지했다.`);
      news('🌏 WBC 우승! 대한민국이 세계 정상에 섰다!', 'news');
    } else {
      nationalNote = 'WBC 국가대표로 출전! 대한민국은 4강에서 아쉽게 탈락했다.';
      story(`${p.year}년 WBC 국가대표로 태극마크를 달았다.`);
    }
  }
  // finals / championship series presentation
  let final = null;
  if (series) {
    const gamesOut = series.games.map(g => ({ no: g.no, score: g.score.slice(), hero: g.hero, win: g.win }));
    if (climax && gamesOut.length) {
      const last = gamesOut[gamesOut.length - 1];
      last.hero = `${climax.out} — ${climax.fx}`;
      last.climax = true;
    }
    final = {
      name: series.name, opp: series.opp, my: series.myWins, oppW: series.oppWins,
      champ: series.winner === 'my', mvp: series.mvp, games: gamesOut,
      hero: (gamesOut[gamesOut.length - 1] || {}).hero || ''
    };
    sanitizeFinal(final, p.position !== 'pitcher');
    if (final.mvp) { p.trophies.push(`${yearNow} ${final.name} MVP`); p.totals.wsMvp = (p.totals.wsMvp || 0) + 1; }
  }
  // v5.1 — 결승 승부처 기록 (시즌 결산 '시즌의 순간'에 표시)
  const climaxNote = climax ? {
    place: climax.place, sit: climax.sit, choice: climax.choice, out: climax.out, fx: climax.fx,
    tier: climax.tier, side: climax.side, resultedInWin: !!champ,
    label: series ? `${series.name} 7차전` : `${compLabel(cfg.key)} 결승`
  } : null;
  // injury note from events
  const injuryNote = p.injuryNote || '';

  // growth
  const gr = applyGrowth(p, cfg, share, perf);
  if (p.salary) p.maxSalary = Math.max(p.maxSalary || 0, p.salary);

  // totals (pro only)
  if (cfg.pro) {
    const t = p.totals;
    t.seasons++;
    if (b) { t.games += b.gp; t.ab += b.ab; t.h += b.h; t.hr += b.hr; t.rbi += b.rbi; t.r += b.r; t.sb += b.sb; t.bb += b.bb; }
    if (q) { t.games += q.g; t.ip += q.ip; t.er += q.er; t.w += q.w; t.l += q.l; t.so += q.so; t.sv += q.sv; }
    awards.forEach(a => {
      if (a.n === '리그 MVP') t.mvp++;
      if (a.n === '사이영상' || a.n === '최동원상') t.cy++;
      if (a.n === '골든글러브' || a.n === '실버슬러거') t.gg++;
      if (a.n === '올스타 선정') t.allstar++;
      if (a.n === '신인왕') t.roy++;
    });
  }

  const levelLabel = phaseName(p);
  // history summary
  let sum = '';
  if (b) sum += `타율 ${f3(b.avg)} · ${b.hr}홈런 · ${b.rbi}타점`;
  if (q) sum += (sum ? ' / ' : '') + `${q.w}승 ${q.l}패 · ERA ${q.era.toFixed(2)} · ${q.so}K`;
  if (!sum) sum = '출전 기록 없음';
  const awardNames = awards.map(a => (a.icon || '') + ' ' + a.n);
  if (champ) awardNames.unshift('🏆 ' + compLabel(cfg.key) + ' 우승');

  // reactions
  const reactions = makeReactions(p, cfg, b, q, awards, team, champ, share);

  const seasonPicks = (ctx.picks || []).map(x => ({ id: x.id, title: x.title, opt: x.optTitle, chips: x.chips, text: x.text, tag: x.tag }));

  const r = {
    year: yearNow, age: ageNow, levelLabel, levelKey: cfg.key, team: p.team, games: cfg.games,
    teamWins: team.wins, teamLosses: team.losses, playoff: team.playoff, champ, shareLabel: roleLabel(share), share,
    b, q, awards: awardNames, awardObjs: awards, growth: gr, prevOvr, newOvr: gr.after,
    camp: ctx.camp, eventText: ctx.eventText, eventOutcome: ctx.eventOutcome, clamp: ctx.clutchResult,
    climax: climaxNote, seasonPicks,
    injuryNote, reactions, summary: sum, ceremony, samsung, nationalNote, final, godSeason,
    needRoute: false, routeFallback: null, routeOutcome: null, fa: false, faOffers: null,
    posting: false, trade: false, tradeOffers: null, retirePrompt: false,
    ack: false, transition: null, transitionOutcome: null, feed: null, stub: false
  };

  // news & story triggers
  if (b && b.hr > 0 && !p.trophies.includes('첫 홈런')) { p.trophies.push('첫 홈런'); story(`${yearNow}년, 프로/아마추어 무대에서 첫 홈런을 때렸다.`); }
  if (awards.some(a => a.mega)) { story(`${yearNow}년, 만장일치 MVP를 수상했다!`); news(`👑 ${p.name}, 만장일치 MVP 수상!`, 'news'); }
  if (champ) news(`🏆 ${p.team}, ${compLabel(cfg.key)} 우승!`, 'news');
  if (climaxNote) story(`${yearNow}년 ${climaxNote.place}, ${climaxNote.out}`);

  // progression by phase
  p.age++; p.year++; p.training = 2;
  p.fatigue = clamp(p.fatigue - (two ? 14 : 20), 0, 100);
  p.condition = clamp(p.condition + rnd(5, 12), 20, 100);
  p.coachTrust = clamp(p.coachTrust + (perf > 0.6 ? rnd(1, 4) : rnd(-2, 2)), 5, 99);
  if (state.god && state.god.injuryImmune) { p.fatigue = 0; p.condition = 100; }

  if (p.phase === 'school') {
    if (p.grade < 3) { p.grade++; }
    else { p.phase = 'route'; r.needRoute = true; r.routeFallback = ['kbo', 'mlb', 'college', 'indie']; }
  } else if (p.phase === 'college') {
    if (p.collegeYear < 4) { p.collegeYear++; }
    else { p.phase = 'route'; r.needRoute = true; r.routeFallback = ['kbo', 'mlb', 'indie']; }
  } else if (p.phase === 'indie') {
    p.phase = 'route'; r.needRoute = true; r.routeFallback = ['kbo', 'mlb', 'indie'];
  } else if (p.phase === 'minor') {
    // promotion check
    const promoted = tryPromote(p, cfg, gr.after, r);
    if (!promoted) p.contract = Math.max(0, p.contract - 1);
  } else if (p.phase === 'pro') {
    p.contract = Math.max(0, p.contract - 1);
    p.yearsAtTeam++;
    if (p.league === 'KBO' && p.overall >= 80 && p.age < 32 && chance(0.2)) r.posting = true;
    if (p.contract === 0 && gr.after >= 58 && p.age < 40) { r.fa = true; r.faOffers = makeFAOffers(p); }
    else if (p.contract > 0 && p.coachTrust < 58 && p.age < 36 && chance(0.18)) { r.trade = true; r.tradeOffers = makeTradeOffers(p); }
    if (p.age >= 36) r.retirePrompt = true;
  }

  p.hist.push({
    year: yearNow, age: ageNow, level: levelLabel, team: r.team, wins: team.wins, losses: team.losses,
    b: b ? { gp: b.gp, avg: b.avg, hr: b.hr, rbi: b.rbi, sb: b.sb, ops: b.ops } : null,
    q: q ? { g: q.g, w: q.w, l: q.l, era: q.era, so: q.so, sv: q.sv, ip: q.ip } : null,
    awards: awardNames, champ, summary: sum, ovr: gr.after
  });
  reactions.forEach(x => news(x.text, x.kind));

  p.lastDiffs = gr.diffs || {};
  p.lastDeltaOvr = gr.after - prevOvr;
  // 선택형 전환점(시즌 후) + 팬 반응 피드
  try {
    const tev = (p.phase !== 'retired' && p.phase !== 'route') ? chooseEvent(p, {}, ctx.eventId, p.lastEventId ? [p.lastEventId] : []) : null;
    r.transition = tev ? { id: tev.id, title: tev.title, text: tev.text } : null;
    if (tev) state.lastEventId = tev.id;
  } catch (e) { r.transition = null; }
  try { r.feed = buildCommunityFeed(p, r); } catch (e) { r.feed = null; }
  state.result = r;
  state.ctx = null;
  state.pending = { kind: 'summary' };
  p.overall = gr.after;
  save(); renderGame();
  if (gr.after > prevOvr) { const el = $('ovrBadge'); if (el) el.classList.add('ovrflash'); }
}

/* ================= v5 auto season engine ================= */
function gr0(x) { return x; }
function compLabel(key) {
  return ({
    MLB: '월드시리즈', KBO: '한국시리즈', KF: 'KBO 퓨처스리그', HS: '고교 대회', COL: '대학 리그', IND: '독립리그',
    R: 'MLB 루키리그', A: '싱글A', AA: '더블A', AAA: '트리플A'
  })[key] || '리그';
}
function chooseEvent(p, ctx, excludeId, avoidIds) {
  const skip = new Set(avoidIds || []);
  if (excludeId) skip.add(excludeId);
  const ok = e => (!e.when || e.when(p, ctx || {}));
  let pool = EVENTS.filter(e => ok(e) && !skip.has(e.id));
  if (!pool.length) pool = EVENTS.filter(ok);
  if (!pool.length) return null;
  const total = pool.reduce((s, e) => s + (e.weight || 1), 0);
  let r = Math.random() * total;
  for (const e of pool) { r -= (e.weight || 1); if (r <= 0) return e; }
  return pool[pool.length - 1];
}
function computeShare(p, cfg, roll) {
  const diff = p.overall - cfg.par + (p.coachTrust - 50) * 0.12;
  let base;
  if (p.phase === 'school') base = clamp(0.50 + diff * 0.04, 0.25, 0.97);
  else if (p.phase === 'college') base = clamp(0.55 + diff * 0.04, 0.25, 0.97);
  else if (p.phase === 'indie' || p.phase === 'minor') base = clamp(0.58 + diff * 0.035, 0.25, 0.97);
  else base = clamp(0.55 + diff * 0.035, 0.08, 0.99);
  const r = roll == null ? (0.9 + Math.random() * 0.15) : roll;
  return clamp(base * r, 0.05, 1);
}
function seasonShare(p, cfg, ctx) {
  const roll = ctx && ctx.shareRoll != null ? ctx.shareRoll : null;
  const base = computeShare(p, cfg, roll);
  return clamp(base + ((ctx && ctx.mods && ctx.mods.share) || 0), 0.05, 1);
}
function estimateShare(p) {
  const cfg = seasonCfg(p);
  const diff = p.overall - cfg.par + (p.coachTrust - 50) * 0.12;
  if (p.phase === 'pro') return clamp(0.55 + diff * 0.035, 0.08, 1);
  if (p.phase === 'minor' || p.phase === 'indie') return clamp(0.58 + diff * 0.035, 0.25, 1);
  if (p.phase === 'college') return clamp(0.55 + diff * 0.04, 0.25, 0.97);
  return clamp(0.50 + diff * 0.04, 0.25, 0.97);
}
function autoCampOption(p) {
  const opts = campOptions(p);
  if (!opts.length) return null;
  const score = o => {
    let s = 0;
    (o.keys || []).forEach(k => {
      if (p.position === 'batter' && !BAT_KEYS.includes(k)) return;
      if (p.position === 'pitcher' && BAT_KEYS.includes(k)) return;
      s += 1 + (state.focus.includes(k) ? 1.3 : 0) + Math.max(0, p.potential - getStat(p, k)) * 0.02;
    });
    if (o.id === 'camp_body' && (p.fatigue > 55 || p.condition < 60)) s += 2.5;
    return s + Math.random() * 0.8;
  };
  let best = opts[0], bs = -1;
  opts.forEach(o => { const sc = score(o); if (sc > bs) { bs = sc; best = o; } });
  return best;
}
function applyCampOpt(opt) {
  const p = state.p, ctx = state.ctx;
  const got = [];
  (opt.keys || []).forEach(k => {
    if (p.position === 'batter' && !BAT_KEYS.includes(k)) return;
    if (p.position === 'pitcher' && BAT_KEYS.includes(k)) return;
    const g = 1 + (chance(0.5) ? 1 : 0) + (state.focus.includes(k) ? 1 : 0);
    const d = addStat(p, k, g, null);
    if (d > 0) got.push(`${SKILL[k]} +${d}`);
  });
  if (opt.id === 'camp_body') { p.fatigue = clamp(p.fatigue - 15, 0, 100); p.condition = clamp(p.condition + 12, 0, 100); }
  p.overall = calcOvr(p); p.peakOvr = Math.max(p.peakOvr, p.overall);
  ctx.camp = opt.title + ' — ' + opt.text + (got.length ? ` (${got.join(', ')})` : '');
  if (state.god && state.god.injuryImmune) { p.fatigue = 0; p.condition = 100; }
}
function autoEventOptIdx(p, ev) {
  let best = 0, bs = -1;
  ev.opts.forEach((o, i) => {
    let s = Math.random() * 1.2;
    const d = String(o.d || '');
    relevantKeys(p).forEach(k => { if (state.focus.includes(k) && d.includes(SKILL[k])) s += 1.5; });
    if (/사기|컨디션|신뢰|인기/.test(d)) s += 0.4;
    if (s > bs) { bs = s; best = i; }
  });
  return best;
}
function applyEventOpt(ev, i) {
  const p = state.p, ctx = state.ctx, opt = ev.opts[i];
  if (!opt) return;
  const text = opt.run(p);
  if (state.god && state.god.injuryImmune) { p.fatigue = 0; p.condition = 100; p.injuryNote = ''; }
  ctx.eventId = ev.id; ctx.eventTitle = ev.title; ctx.eventText = ev.title; ctx.eventOutcome = text;
  p.overall = calcOvr(p); p.peakOvr = Math.max(p.peakOvr, p.overall);
}
function autoClutchIdx(p, sc) {
  let best = 0, bs = -1e9;
  sc.opts.forEach((o, i) => {
    const v = getStat(p, o.stat) + Math.random() * 6;
    if (v > bs) { bs = v; best = i; }
  });
  return best;
}
function resolveClutchAuto(i) {
  const p = state.p, ctx = state.ctx, sc = ctx.clutch;
  const opt = sc.opts[i] || sc.opts[0];
  const statV = getStat(p, opt.stat);
  const clutchStat = sc.side === 'bat' ? p.bat.clutch : p.pit.command;
  const score = (statV - ctx.par) * 1.8 + (clutchStat - ctx.par) * 0.5 + rnd(-26, 26) + (p.condition - 60) * 0.15;
  let tier;
  if (score >= 30) tier = 3; else if (score >= 6) tier = 2; else if (score >= -16) tier = 1; else tier = 0;
  const T = CLUTCH_TEXT[sc.side][tier];
  if (tier === 3) { p.fame = clamp(p.fame + 6, 0, 100); p.coachTrust = clamp(p.coachTrust + 4, 0, 99); p.morale = clamp(p.morale + 5, 0, 100); addStat(p, sc.side === 'bat' ? 'clutch' : 'command', 1); }
  else if (tier === 2) { p.fame = clamp(p.fame + 3, 0, 100); p.coachTrust = clamp(p.coachTrust + 2, 0, 99); }
  else if (tier === 0) { p.fame = clamp(p.fame - 1, 0, 100); p.coachTrust = clamp(p.coachTrust - 2, 0, 99); p.morale = clamp(p.morale - 4, 0, 100); }
  ctx.clutchMod = tier === 3 ? 2 : tier === 2 ? 1 : tier === 1 ? 0 : -1;
  const highlight = `${sc.place} ${T.out}`;
  ctx.clutchResult = { tier, out: T.out, cls: T.cls, fx: T.fx, highlight, place: sc.place, sit: sc.sit, lines: clutchLines(sc.side, opt, tier) };
  if (tier === 3) story(`${p.year}년 ${sc.place}, ${T.out} — 역사에 남을 한 방.`);
  return ctx.clutchResult;
}

/* ================= v5.1 interactive season engine =================
   진행 바가 흐르다가 두 번(전반기 38% · 후반기 76%) 멈춰 '시즌 중 상황 카드'를 띄우고,
   결승(한국시리즈·월드시리즈·고교/대학 결승)에 진출하면 88% 지점에서
   '마지막 승부처' 카드로 마지막 승부 수를 직접 고르게 한다. 건너뛰기(자동)는 언제든 가능. */
const SEASON_MS = 5600;
const PAUSE_M1 = 0.38, PAUSE_M2 = 0.76, PAUSE_CLIMAX = 0.88;
function startSeason(opts) {
  if (!state) return;
  const p = state.p;
  if (p.phase === 'retired') { toast('이미 은퇴한 선수입니다.'); return; }
  if (hasBlockingDecision() || p.phase === 'route') {
    decisionOpen = true; renderFlow();
    toast('남아 있는 결정을 먼저 마쳐 주세요.');
    return;
  }
  const cfg = seasonCfg(p);
  const roll = 0.9 + Math.random() * 0.15;
  state.ctx = {
    ...cfg, year: p.year, age: p.age, share: 0, shareRoll: roll, camp: null, eventId: null, eventText: null, eventOutcome: null,
    clutch: null, clutchResult: null, clutchMod: 0, injuryNote: '', mods: {}, picks: [], pre: null, climax: null
  };
  state.result = null;
  p.injuryNote = '';
  const camp = autoCampOption(p);
  if (camp) applyCampOpt(camp);
  const mom = pickSeasonMoments(p, state.ctx);
  state.lastMomentIds = ((state.lastMomentIds || []).concat(mom.map(e => e.id))).slice(-6);
  const total = Math.max(1, cfg.games);
  state.pending = {
    kind: 'auto', cur: 0, total, ms: [], t0: null, dur: SEASON_MS, elapsed: 0,
    stage: 'moments', momentIdx: 0, momentIds: mom.map(e => e.id), climaxInfo: null,
    picks: [], climaxChoice: null, finalized: false, paused: null, lastChosen: null
  };
  decisionOpen = false;
  save(); renderGame(); renderFlow();
  if (opts && opts.instant) skipAuto();
}
/* 결승 진출 여부를 승부처 전에 판정: 정규시즌 결과(b·q·team)를 미리 시뮬레이션해 ctx.pre 에 고정한다.
   실제 결산(finalizeSeason)은 이 값을 그대로 쓰므로 '결승 승부처' 선택과 최종 성적이 100% 일치한다. */
function previewSeasonEnd() {
  const p = state.p, ctx = state.ctx;
  if (!ctx) return null;
  if (ctx.pre) return ctx.pre.finalInfo || null;
  const mods = ctx.mods || {};
  const cfg = { key: ctx.key, label: ctx.label, games: ctx.games, par: ctx.par, baseAvg: ctx.baseAvg, baseSlg: ctx.baseSlg, baseEra: ctx.baseEra, pro: ctx.pro, teamStr: ctx.teamStr, mods };
  ctx.share = seasonShare(p, cfg, ctx);
  const share = ctx.share, two = p.position === 'two';
  if (!ctx.clutch) { ctx.clutch = makeClutch(p); resolveClutchAuto(autoClutchIdx(p, ctx.clutch)); }
  const b = p.position !== 'pitcher' ? simBat(p, cfg, share * (two ? 0.9 : 1)) : null;
  const q = p.position !== 'batter' ? simPit(p, cfg, share * (two ? 0.9 : 1)) : null;
  const perf = perfOf(b, q);
  const team = simTeam(p, cfg, share, perf);
  const godSeason = !!(state.god && (state.god.season || state.god.always));
  if (godSeason) { team.playoff = true; team.champ = true; }
  let finalInfo = null;
  if (team.playoff) {
    let opp = '';
    if (cfg.pro) {
      const poolS = (cfg.key === 'MLB' ? MLB_TEAMS : KBO_TEAMS).map(t => t[0]).filter(t => t !== p.team);
      opp = pick(poolS);
      finalInfo = { name: cfg.key === 'MLB' ? '월드시리즈' : '한국시리즈', opp, pro: true };
    } else {
      const pool = p.phase === 'school' ? KR_SCHOOLS.filter(x => x !== p.team) : p.phase === 'college' ? COLLEGES.filter(x => x !== p.team) : ['독립리그 라이벌 팀'];
      opp = pool.length ? pick(pool) : '라이벌 팀';
      finalInfo = { name: compLabel(cfg.key) + ' 결승', opp, pro: false };
      team.champ = false;
    }
  }
  ctx.pre = { b, q, perf, team, opp: finalInfo ? finalInfo.opp : '', finalInfo };
  return finalInfo;
}
function nextPausePoint(pd) {
  if (!pd || pd.kind !== 'auto') return null;
  if (pd.stage === 'moments' && pd.momentIdx === 0) return PAUSE_M1;
  if (pd.stage === 'moments' && pd.momentIdx === 1) return PAUSE_M2;
  if (pd.stage === 'climax' && !pd.climaxChoice) return PAUSE_CLIMAX;
  return null;
}
function autoStatusText(r, frac) {
  const ctx = state && state.ctx, pd = state && state.pending, p = state && state.p;
  const pro = r ? (r.levelKey === 'KBO' || r.levelKey === 'MLB') : !!(ctx && ctx.pro);
  const isPit = r ? (r.q && !r.b) : !!(p && p.position === 'pitcher');
  const inFinal = !!(pd && pd.stage === 'climax') || !!(r && (r.final || r.champ));
  if (frac < 0.10) return '스프링캠프를 치르고 있어요';
  if (frac < 0.25) return isPit ? '선발 경쟁을 하고 있어요' : '주전 경쟁을 하고 있어요';
  if (frac < 0.52) return pro ? '전반기 순위 싸움 중이에요' : '대회 순위 싸움 중이에요';
  if (frac < 0.76) return pro ? '후반기 승부처에 돌입했어요' : '토너먼트 승부처에 돌입했어요';
  if (frac < 0.93) return inFinal ? (pro ? '가을야구를 치르고 있어요' : '결승 무대에 올랐어요') : '마지막 라운드를 치르고 있어요';
  if (inFinal) return pro ? '파이널 시리즈를 치르고 있어요' : '파이널 라운드를 치르고 있어요';
  return pro ? '마지막 경기를 치르고 있어요' : '파이널 라운드를 치르고 있어요';
}
function buildMilestones(r) {
  const ms = [];
  if (!r) return ms;
  const add = (at, text) => { if (text && !ms.some(m => m.text === text)) ms.push({ at, text }); };
  if (r.godSeason) add(0.16, '신계 시즌 폭발 중!');
  const aw = r.awardObjs || [];
  if (aw.some(a => a.n === '올스타 선정')) add(0.42, '올스타 선정!');
  if (aw.some(a => a.n === '리그 MVP')) add(0.70, '리그 MVP 레이스 선두!');
  if (r.b) {
    if (r.b.hr >= 40) add(0.62, '40홈런 돌파!');
    else if (r.b.hr >= 30) add(0.62, '30홈런 돌파!');
    else if (r.b.hr >= 20) add(0.66, '20홈런 돌파!');
    if (r.b.avg >= 0.330) add(0.74, '타격왕 경쟁 중!');
    if (r.b.rbi >= 100) add(0.80, '100타점 돌파!');
  }
  if (r.q) {
    if (r.q.era <= 2.50 && r.q.ip >= 30) add(0.66, 'ERA 2점대 질주!');
    if (r.q.so >= 150) add(0.72, `${r.q.so}탈삼진 돌파!`);
    if (r.q.w >= 15) add(0.80, `${r.q.w}승 달성!`);
    if (r.q.sv >= 30) add(0.82, '30세이브 돌파!');
  }
  if (r.promotedTo) add(0.88, `${r.promotedTo} 콜업!`);
  if (r.nationalNote && /우승/.test(r.nationalNote)) add(0.90, 'WBC 우승!');
  if (r.final) add(0.93, `${r.final.name} 진출!`);
  if (r.climax) add(0.94, `${r.climax.place} — ${r.climax.out}`);
  if (r.champ) add(0.985, `${compLabel(r.levelKey)} 우승!`);
  ms.sort((a, b) => a.at - b.at);
  return ms.slice(0, 5);
}
function clearAuto() { if (autoTimer) { clearInterval(autoTimer); clearTimeout(autoTimer); autoTimer = null; } }
function paintAuto(cur) {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') return;
  const r = state.result, total = pd.total || 1;
  const frac = clamp(cur / total, 0, 1);
  const fill = $('autoFill'); if (fill && fill.style) fill.style.width = (Math.round(frac * 1000) / 10) + '%';
  const st = $('autoStatus'); if (st) st.textContent = autoStatusText(r, frac);
  const cnt = $('autoCount'); if (cnt) cnt.textContent = `${cur}경기 / ${total}경기`;
  const box = $('autoMs');
  if (box) {
    const shown = (pd.ms || []).filter(m => frac >= m.at);
    const html = shown.map(m => `<div class="auto-ms-item"><span class="golddot"></span>${esc(m.text)}</div>`).join('');
    if (box._html !== html) { box.innerHTML = html; box._html = html; }
  }
  const pkb = $('autoPicks');
  if (pkb) {
    const items = (pd.picks || []).map(x => `<div class="auto-pick"><i>✓</i><span>${esc(x.title)} — ${esc(x.optTitle)}</span></div>`).join('') +
      (pd.climaxChoice ? `<div class="auto-pick clim"><i>🏆</i><span>${esc(pd.climaxChoice.place)} — ${esc(pd.climaxChoice.out)}</span></div>` : '');
    if (pkb._html !== items) { pkb.innerHTML = items; pkb._html = items; }
  }
}
function tickAuto(elapsedMs) {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') return null;
  const dur = pd.dur || SEASON_MS;
  if (pd.paused) {
    pd.cur = Math.round(((pd.elapsed || 0) / dur) * pd.total);
    paintAuto(pd.cur);
    return pd.cur;
  }
  pd.elapsed = Math.max(0, Number(elapsedMs) || 0);
  let frac = clamp(pd.elapsed / dur, 0, 1);
  const stop = nextPausePoint(pd);
  if (stop != null && frac >= stop) {
    pd.elapsed = stop * dur;
    pd.cur = Math.round(stop * pd.total);
    paintAuto(pd.cur);
    pauseAuto(stop);
    return pd.cur;
  }
  pd.cur = Math.round(frac * pd.total);
  paintAuto(pd.cur);
  if (frac >= 1) finishAuto();
  return pd.cur;
}
function pauseAuto(stop) {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') return;
  clearAuto();
  pd.paused = stop || true;
  const total = pd.total || 1;
  pd.cur = Math.round(autoFracOf(pd) * total);
  paintAuto(pd.cur);
  if (pd.stage === 'moments') openMomentSheet();
  else if (pd.stage === 'climax') openClimaxSheet();
  renderFlow();
}
function autoFracOf(pd) {
  const dur = (pd && pd.dur) || SEASON_MS;
  return clamp(((pd && pd.elapsed) || 0) / dur, 0, 1);
}
function finishAuto() {
  clearAuto();
  if (!state || !state.pending || state.pending.kind !== 'auto') return;
  if (!state.pending.finalized) { autoCompleteSeason(); return; }
  state.pending = { kind: 'summary' };
  save(); renderFlow();
}
function startAutoAnim() {
  clearAuto();
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto' || pd.paused) return;
  if (typeof setInterval !== 'function') return;
  if (pd.t0 == null) pd.t0 = Date.now() - (pd.elapsed || 0);
  const started = pd.t0;
  autoTimer = setInterval(() => {
    const pdd = state && state.pending;
    if (!pdd || pdd.kind !== 'auto') { clearAuto(); return; }
    if (pdd.paused) { clearAuto(); return; }
    const dur = pdd.dur || SEASON_MS;
    const elapsed = Date.now() - started;
    pdd.elapsed = elapsed;
    const frac = clamp(elapsed / dur, 0, 1);
    const stop = nextPausePoint(pdd);
    if (stop != null && frac >= stop) {
      pdd.elapsed = stop * dur;
      pdd.cur = Math.round(stop * pdd.total);
      paintAuto(pdd.cur);
      pauseAuto(stop);
      return;
    }
    pdd.cur = Math.round(frac * pdd.total);
    paintAuto(pdd.cur);
    if (frac >= 1) {
      clearAuto();
      if (typeof setTimeout === 'function') setTimeout(() => { if (state && state.pending && state.pending.kind === 'auto' && !state.pending.paused) finishAuto(); }, 300);
      else finishAuto();
    }
  }, 40);
}
function resumeAuto() {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') return;
  pd.paused = null;
  pd.t0 = Date.now() - (pd.elapsed || 0);
  renderFlow();
  startAutoAnim();
}
function autoClimaxIdx(p, cl) {
  let best = 0, bs = -1e9;
  (cl.opts || []).forEach((o, i) => { const v = getStat(p, o.stat) + Math.random() * 6; if (v > bs) { bs = v; best = i; } });
  return best;
}
function autoCompleteSeason() {
  const pd = state && state.pending, p = state && state.p, ctx = state && state.ctx;
  if (!pd || pd.kind !== 'auto' || !ctx) return;
  if (!pd.picks) pd.picks = [];
  while (pd.stage === 'moments' && pd.momentIdx < 2) {
    const id = pd.momentIds[pd.momentIdx];
    const ev = SEASON_MOMENTS.find(e => e.id === id) || seasonMomentPool(p, ctx)[0];
    if (ev) {
      const idx = autoSeasonOptIdx(p, ev);
      const rec = applySeasonMomentOpt(p, ctx, ev, idx);
      if (rec) pd.picks.push(rec);
    }
    pd.momentIdx++;
    pd.lastChosen = null;
  }
  if (pd.stage === 'moments') {
    const info = previewSeasonEnd();
    if (info) { pd.stage = 'climax'; pd.climaxInfo = makeClimax(p, ctx, info); }
    else { pd.stage = 'post'; finalizeSeason(); state.pending = { kind: 'summary' }; save(); renderFlow(); return; }
  }
  if (pd.stage === 'climax' && !pd.climaxChoice && pd.climaxInfo) {
    const cl = pd.climaxInfo;
    const idx = autoClimaxIdx(p, cl);
    const res = scoreClimaxChoice(p, ctx, cl, idx);
    pd.climaxChoice = Object.assign({ optIdx: idx }, res);
    ctx.climax = { tier: res.tier, winBonus: res.winBonus, mvpBonus: res.mvpBonus, out: res.out, fx: res.fx, place: res.place, sit: res.sit, choice: res.choice, side: res.side };
  }
  if (pd.stage === 'climax') { ctx.climax = ctx.climax || (pd.climaxChoice ? { tier: pd.climaxChoice.tier, winBonus: pd.climaxChoice.winBonus, mvpBonus: pd.climaxChoice.mvpBonus, out: pd.climaxChoice.out, fx: pd.climaxChoice.fx, place: pd.climaxChoice.place, sit: pd.climaxChoice.sit, choice: pd.climaxChoice.choice, side: pd.climaxChoice.side } : null); pd.stage = 'post'; }
  finalizeSeason();
  state.pending = { kind: 'summary' };
  save(); renderFlow();
}
function skipAuto() {
  if (!state) return;
  closeSheet();
  clearAuto();
  const pd = state.pending;
  if (!pd || pd.kind !== 'auto') return;
  autoCompleteSeason();
}
/* ---------- 시즌 중 상황 카드 (하단 시트) ---------- */
function currentMoment() {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto' || pd.stage !== 'moments' || !state.ctx) return null;
  const id = pd.momentIds[pd.momentIdx];
  const ev = SEASON_MOMENTS.find(e => e.id === id) || null;
  if (!ev) return null;
  const text = typeof ev.text === 'function' ? ev.text(state.p, state.ctx) : ev.text;
  return { ev, text };
}
function openMomentSheet() {
  const cur = currentMoment();
  if (!cur) return;
  const pd = state.pending, ev = cur.ev;
  const half = pd.momentIdx === 0 ? '전반기' : '후반기';
  const optsHTML = (ev.opts || []).map((o, i) => `<button type="button" class="mom-opt" data-momentopt="${i}">
    <span class="mom-opt-top"><b>${esc(o.t)}</b><span class="mom-risk ${o.risk === '하이리스크' ? 'hi' : o.risk === '밸런스' ? 'mid' : 'safe'}">${esc(o.risk || '안전')}</span></span>
    <small>${esc(o.d || '')}</small>
    <span class="mom-chips">${(o.chips || []).map(c => `<i>${esc(c)}</i>`).join('')}</span>
  </button>`).join('');
  const body = `<div class="mom-card">
    <div class="mom-kicker"><span class="mom-ico">${esc(ev.icon || '⚡')}</span>${esc(half)} · 시즌 중 상황 카드 <span class="mom-prog">${pd.momentIdx + 1}/2</span></div>
    <p class="mom-sit">${esc(cur.text)}</p>
    <div class="mom-opts">${optsHTML}</div>
    <button type="button" class="mom-skip" data-action="skipAuto">건너뛰기(자동) — 이 상황을 자동으로 넘기기</button>
  </div>`;
  openSheet({ title: `${ev.icon || '⚡'} ${ev.title}`, hideCancel: true, hideOk: true, body, onCancel: () => { if (state && state.pending && state.pending.paused && state.pending.kind === 'auto') openMomentSheet(); } });
}
function chooseMomentOpt(i) {
  const pd = state && state.pending;
  const cur = currentMoment();
  if (!pd || pd.kind !== 'auto' || !cur || pd.stage !== 'moments') return;
  if (pd.lastChosen && pd.lastChosen.idx === pd.momentIdx) return;
  const p = state.p, ctx = state.ctx, ev = cur.ev;
  const optIdx = ev.opts[i] ? i : 0;
  const opt = ev.opts[optIdx];
  const rec = applySeasonMomentOpt(p, ctx, ev, optIdx);
  if (!rec) return;
  pd.picks.push(rec);
  pd.lastChosen = { idx: pd.momentIdx };
  save();
  paintAuto(pd.cur);
  const body = `<div class="mom-card">
    <div class="mom-kicker"><span class="mom-ico">${esc(ev.icon || '⚡')}</span>시즌 중 선택 결과</div>
    <div class="mom-pick"><small>나의 선택</small><b>${esc(opt.t)}</b></div>
    <div class="mom-result"><b class="mom-resout">${esc(rec.text)}</b><span class="mom-chips">${(opt.chips || []).map(c => `<i>${esc(c)}</i>`).join('')}</span></div>
    <button type="button" class="mom-continue" data-action="momentContinue">시즌 계속 진행 →</button>
  </div>`;
  openSheet({ title: `${ev.icon || '⚡'} ${ev.title}`, hideCancel: true, hideOk: true, body, onCancel: () => {} });
}
function momentContinue() {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') { closeSheet(); return; }
  closeSheet();
  if (pd.stage !== 'moments') return;
  if (!pd.lastChosen || pd.lastChosen.idx !== pd.momentIdx) return;
  pd.lastChosen = null;
  pd.momentIdx++;
  if (pd.momentIdx >= 2) {
    const info = previewSeasonEnd();
    if (info) { pd.stage = 'climax'; pd.climaxInfo = makeClimax(state.p, state.ctx, info); }
    else {
      finalizeSeason();
      state.pending = pd;
      pd.stage = 'post'; pd.finalized = true; pd.ms = buildMilestones(state.result || {});
    }
  }
  pd.paused = null;
  pd.t0 = Date.now() - (pd.elapsed || 0);
  save(); renderFlow(); startAutoAnim();
}
/* ---------- 결승 마지막 승부처 (하단 시트) ---------- */
function climDiamondSVG(bases) {
  const b = bases || [0, 0, 0];
  const sq = (cx, cy, on) => `<rect x="${cx - 6.5}" y="${cy - 6.5}" width="13" height="13" rx="2" transform="rotate(45 ${cx} ${cy})" fill="${on ? '#f59e0b' : 'rgba(255,255,255,.10)'}" stroke="${on ? '#fde68a' : 'rgba(255,255,255,.28)'}" stroke-width="1.2"/>`;
  return `<svg class="clim-dia" viewBox="0 0 120 96" aria-hidden="true">
    <path d="M60 88 L14 52 L60 16 L106 52 Z" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.22)" stroke-width="1.5"/>
    <path d="M60 72 L34 52 L60 32 L86 52 Z" fill="rgba(34,197,94,.16)" stroke="rgba(34,197,94,.45)" stroke-width="1.5"/>
    <circle cx="60" cy="78" r="6" fill="#e5e7eb" stroke="#94a3b8" stroke-width="1.2"/>
    ${sq(69.5, 48.5, b[0])}${sq(60, 33, b[1])}${sq(50.5, 48.5, b[2])}
  </svg>`;
}
function openClimaxSheet() {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto' || pd.stage !== 'climax' || !pd.climaxInfo) return;
  const p = state.p, cl = pd.climaxInfo;
  const optsHTML = (cl.opts || []).map((o, i) => `<button type="button" class="mom-opt clim-opt" data-climaxopt="${i}">
    <span class="mom-opt-top"><b>${esc(o.t)}</b><span class="mom-risk ${o.risk === '하이리스크' ? 'hi' : o.risk === '밸런스' ? 'mid' : 'safe'}">${esc(o.risk || '안전')}</span></span>
    <small>${esc(o.d || '')}</small>
    <span class="mom-chips">${(o.chips || []).map(c => `<i>${esc(c)}</i>`).join('')}</span>
  </button>`).join('');
  const body = `<div class="clim-card">
    <div class="clim-kicker"><span class="clim-badge">🏆 ${esc(cl.name)}</span><span class="clim-inning">${esc(cl.place)} · ${cl.outs}아웃</span></div>
    <div class="clim-board">
      <div class="clim-side">${emblemHTML(p.team, 'emb')}<b>${esc(p.team)}</b></div>
      <div class="clim-score"><span class="clim-num">${cl.score[0]}</span><i>:</i><span class="clim-num">${cl.score[1]}</span><small>${esc(cl.place)} · ${cl.side === 'bat' ? '공격' : '수비'}</small></div>
      <div class="clim-side">${emblemHTML(cl.opp, 'emb')}<b>${esc(cl.opp)}</b></div>
    </div>
    <div class="clim-field">${climDiamondSVG(cl.bases)}<div class="clim-sit">${esc(cl.sit)}</div></div>
    <div class="clim-ask">마지막 승부 수를 고르세요 — 선택이 우승과 MVP, 명장면을 가릅니다</div>
    <div class="mom-opts">${optsHTML}</div>
    <button type="button" class="mom-skip" data-action="skipAuto">건너뛰기(자동) — 자동으로 마지막 승부</button>
  </div>`;
  openSheet({ title: `🏆 ${cl.place} · 마지막 승부처`, hideCancel: true, hideOk: true, body, onCancel: () => { if (state && state.pending && state.pending.paused && state.pending.kind === 'auto') openClimaxSheet(); } });
}
function chooseClimaxOpt(i) {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto' || pd.stage !== 'climax' || !pd.climaxInfo || pd.climaxChoice) return;
  const p = state.p, ctx = state.ctx, cl = pd.climaxInfo;
  const idx = cl.opts[i] ? i : 0;
  const res = scoreClimaxChoice(p, ctx, cl, idx);
  pd.climaxChoice = Object.assign({ optIdx: idx }, res);
  save();
  const body = `<div class="clim-card">
    <div class="clim-kicker"><span class="clim-badge">🏆 ${esc(cl.place)}</span><span class="clim-inning">마지막 승부 결과</span></div>
    <div class="clim-result ${res.tier >= 2 ? 'win' : 'lose'}">
      <div class="clim-res-tag">${esc(res.tag)}</div>
      <b class="clim-res-out">${esc(res.out)}</b>
      <p>${esc(res.fx)}</p>
    </div>
    <div class="mom-pick"><small>내가 고른 승부 수</small><b>${esc(res.choice)}</b></div>
    <button type="button" class="mom-continue" data-action="climaxContinue">시즌 결산 보기 →</button>
  </div>`;
  openSheet({ title: `🏆 ${cl.place} · 마지막 승부`, hideCancel: true, hideOk: true, body, onCancel: () => {} });
}
function climaxContinue() {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto' || pd.stage !== 'climax' || !pd.climaxChoice) { closeSheet(); return; }
  closeSheet();
  const ch = pd.climaxChoice;
  state.ctx.climax = { tier: ch.tier, winBonus: ch.winBonus, mvpBonus: ch.mvpBonus, out: ch.out, fx: ch.fx, place: ch.place, sit: ch.sit, choice: ch.choice, side: ch.side };
  finalizeSeason();
  state.pending = pd;
  pd.stage = 'post'; pd.finalized = true; pd.paused = null; pd.ms = buildMilestones(state.result || {});
  pd.t0 = Date.now() - (pd.elapsed || 0);
  save(); renderFlow(); startAutoAnim();
}
function ackResult() {
  if (!state || !state.result) { decisionOpen = false; renderFlow(); return; }
  state.result.ack = true;
  if (state.pending && state.pending.kind === 'summary') state.pending = null;
  decisionOpen = false;
  navKey = 'home';
  save(); renderGame(); renderFlow(); scrollTopSoon();
}
function showSummary() {
  if (!state || !state.result) return;
  decisionOpen = false;
  state.pending = { kind: 'summary' };
  renderFlow();
}

/* ================= post-season decisions (다음 진로 / 전환점 / FA …) ================= */
function hasBlockingDecision() {
  const r = state && state.result;
  if (!r) return false;
  return !!(r.needRoute || r.fa || r.trade || r.posting || r.retirePrompt);
}
function hasAnyDecision() {
  const r = state && state.result;
  if (!r) return false;
  return hasBlockingDecision() || !!r.transition;
}
function currentDecisionKind() {
  const r = state && state.result;
  if (!r) return null;
  if (r.needRoute) return 'route';
  if (r.fa) return 'fa';
  if (r.trade) return 'trade';
  if (r.posting) return 'posting';
  if (r.retirePrompt) return 'retire';
  if (r.transition) return 'transition';
  return null;
}
function decisionRows() {
  const r = state && state.result, p = state && state.p;
  if (!r || !p) return [];
  const kind = currentDecisionKind();
  if (!kind) return [];
  if (kind === 'route') {
    const opts = r.routeFallback || ['kbo', 'mlb', 'college', 'indie'];
    const hasKboOffer = state.draftOffer && state.draftOffer.kind === 'kbo' && state.draftOffer.year === p.year && !state.draftOffer.fail;
    const hasMlbOffer = state.draftOffer && state.draftOffer.kind === 'mlb' && state.draftOffer.year === p.year && !state.draftOffer.fail;
    const kboSub = hasKboOffer ? `${state.draftOffer.team} · 제 ${state.draftOffer.round}라운드 전체 ${state.draftOffer.overallPick}순위 계약서 확인` : '국내 프로 입단에 도전합니다';
    const mlbSub = hasMlbOffer ? `${state.draftOffer.team} · ${state.draftOffer.levelName} 계약서 확인` : '해외 구단 테스트에 도전합니다';
    const meta = {
      kbo: ['🇰🇷', hasKboOffer ? 'KBO 신인 드래프트 계약서' : 'KBO 신인 드래프트', kboSub, '지명되면 퓨처스리그에서 프로 커리어를 시작해요.', () => chooseRouteOffer('kbo')],
      mlb: ['🇺🇸', hasMlbOffer ? 'MLB 국제 계약서' : 'MLB 국제 계약', mlbSub, '성공하면 루키리그부터 메이저리그를 노려요.', () => chooseRouteOffer('mlb')],
      college: ['🎓', '대학 진학', '대학 리그에서 더 성장합니다', '대학 무대에서 성장한 뒤 프로 드래프트에 다시 도전해요.', () => resolveRoute('college')],
      indie: ['🌱', '독립리그 입단', '실적으로 다시 기회를 노립니다', '독립리그에서 증명한 뒤 프로 무대를 다시 노려요.', () => resolveRoute('indie')]
    };
    return opts.map(k => ({ icon: meta[k][0], title: meta[k][1], sub: meta[k][2], desc: meta[k][3], onPick: meta[k][4] }));
  }
  if (kind === 'fa') {
    return (r.faOffers || []).map((o, i) => ({
      icon: '💰', title: o.team, sub: `${o.years}년 계약 · 연봉 ${moneyText(p, o.salary)}`,
      desc: `${o.team}과 ${o.years}년 · 연봉 ${moneyText(p, o.salary)}에 계약합니다.`, onPick: () => chooseFA(i)
    }));
  }
  if (kind === 'trade') {
    const arr = (r.tradeOffers || []).map(o => ({
      icon: '🔄', title: `${o.team}로 이적`, sub: '트레이드 수락',
      desc: `${p.team}에서 ${o.team}(으)로 트레이드됩니다. 새 팀에서 다시 주전 경쟁을 시작해요.`, onPick: () => acceptTrade(o.team)
    }));
    arr.push({ icon: '🏠', title: '현재 팀에 남는다', sub: '트레이드 거절', desc: '트레이드를 거절하고 현재 팀에 남기로 합니다.', onPick: () => declineTrade() });
    return arr;
  }
  if (kind === 'posting') {
    return [
      { icon: '🇺🇸', title: 'MLB에 도전한다', sub: '포스팅 수락', desc: '트리플A에서 시작해 메이저리그 콜업을 노립니다.', onPick: () => acceptPosting() },
      { icon: '🏠', title: 'KBO에 남는다', sub: '포스팅 거절', desc: '팬들의 성원에 보답하며 KBO에 남기로 합니다.', onPick: () => declinePosting() }
    ];
  }
  if (kind === 'retire') {
    return [
      { icon: '⚾', title: '한 시즌 더 도전', sub: '은퇴를 미루고 마지막 불꽃을 태운다', desc: '한 시즌 더 뛰며 마지막 불꽃을 태웁니다.', onPick: () => retireMore() },
      { icon: '🏟️', title: '은퇴를 선언한다', sub: '커리어 카드와 인생 이야기를 정리합니다', desc: '유니폼을 벗고 커리어 카드를 남깁니다. 되돌릴 수 없어요.', onPick: () => retireDeclare() }
    ];
  }
  if (kind === 'transition') {
    const ev = EVENTS.find(e => e.id === r.transition.id);
    if (!ev) return [];
    return ev.opts.map((o, i) => ({ icon: ev.icon || '🔀', title: o.t, sub: o.d, desc: `${ev.title} — ${o.d}`, onPick: () => applyTransition(i) }));
  }
  return [];
}
function decisionHeadline() {
  const kind = currentDecisionKind();
  if (kind === 'route') return { kicker: '다음 이야기', title: '다음 진로', desc: r_routeDesc() };
  if (kind === 'fa') return { kicker: '다음 이야기', title: 'FA 계약', desc: '계약이 끝났어요. 마음에 드는 제안을 골라 주세요.' };
  if (kind === 'trade') return { kicker: '다음 이야기', title: '트레이드 제안', desc: '다른 구단이 영입에 관심을 보여요. 어디로 갈까요?' };
  if (kind === 'posting') return { kicker: '다음 이야기', title: 'MLB 포스팅', desc: '메이저리그 구단이 포스팅을 통한 영입 의사를 보였어요.' };
  if (kind === 'retire') return { kicker: '다음 이야기', title: '마지막 선택', desc: `${state.p.age}세. 몸은 예전 같지 않지만, 아직 야구를 사랑한다.` };
  if (kind === 'transition') {
    const r = state.result, ev = r.transition ? EVENTS.find(e => e.id === r.transition.id) : null;
    return { kicker: '다음 이야기', title: '전환점', desc: ev ? `${ev.icon || '🔀'} ${ev.title} — ${ev.text}` : '시즌을 마치고 새로운 선택의 기회가 찾아왔어요.' };
  }
  return { kicker: '다음 이야기', title: '다음 진로', desc: '' };
}
function r_routeDesc() {
  const r = state.result;
  if (r && r.routeFail && r.routeOutcome) return r.routeOutcome;
  return '대회 성적과 활약을 지켜본 학교와 구단에서 연락이 왔어요. 다음 길을 골라 주세요.';
}
function openDecisionSheet(idx) {
  const rows = decisionRows();
  const row = rows[idx];
  if (!row) return;
  pendingPick = row;
  openSheet({
    title: row.title, desc: row.desc || row.sub || '',
    cancelText: '닫기', okText: '선택하기',
    onOk: () => { const pk = pendingPick; pendingPick = null; if (pk && pk.onPick) pk.onPick(); },
    onCancel: () => { pendingPick = null; }
  });
}
function applyTransition(i) {
  const r = state.result;
  if (!r || !r.transition) return;
  const ev = EVENTS.find(e => e.id === r.transition.id);
  if (!ev) { r.transition = null; afterDecision(); return; }
  const opt = ev.opts[i];
  if (!opt) return;
  const text = opt.run(state.p);
  if (state.god && state.god.injuryImmune) { state.p.fatigue = 0; state.p.condition = 100; state.p.injuryNote = ''; }
  state.p.overall = calcOvr(state.p); state.p.peakOvr = Math.max(state.p.peakOvr, state.p.overall);
  r.transition = null; r.transitionOutcome = text;
  toast('전환점을 선택했어요!');
  afterDecision();
}
function afterDecision() {
  draftReveal = null; clearDraftRevealTimer();
  if (state) {
    // "다음 진로" 화면은 꼭 처리해야 하는 결정(진로·FA·트레이드·포스팅·은퇴)이 남아 있을 때만 유지.
    // 선택형 전환점만 남으면 홈 '확인할 일'에 카드로 표시된다.
    if (!hasBlockingDecision()) decisionOpen = false;
    if (state.pending && state.pending.kind === 'summary') state.pending = null;
    if (state.result) state.result.ack = true;
  }
  save(); renderGame(); renderFlow();
}
function openDecisions() {
  if (!state) return;
  if (!hasAnyDecision()) { toast('지금 결정할 일이 없어요.'); return; }
  draftReveal = null; clearDraftRevealTimer();
  decisionOpen = true; renderFlow();
}
function closeFlow() {
  decisionOpen = false;
  if (state && state.pending && state.pending.kind === 'summary') state.pending = null;
  renderFlow(); renderGame();
}

/* ================= community feed (반응 탭) ================= */
const OUTLETS = ['스포츠조선', '스포츠경향', 'MK스포츠', 'OSEN', '일간스포츠', '스포츠서울', 'SBS 스포츠뉴스'];
const COMMUNITIES = ['에펨코리아', '엠엘비파크', '네이버 야구 카페', '디시인사이드 야구 갤러리', 'KBO 팬 커뮤니티'];
const FEED_NICKS = ['국대만봄', '분데스빌런', '치킨직장인', '9회말투아웃', '홈런볼줍는사람', '외야담당', '야구는9회말부터', '직구파', '슬라이더러버', '삼진왕'];
const REPLY_NICKS = ['공은둥글다', '눈물버튼', '야잘알', '벤치탈출각', '만년유망주', '득점권의남자', '불펜에이스'];
const TAG_TEXT = { warm: '훈훈', hype: '열광', funny: '드립', cold: '아쉬움' };
const FEED_TIMES = ['5분 전', '8분 전', '13분 전', '21분 전', '34분 전', '48분 전'];
function commReply(nick, text, meta, likes) {
  return { nick, initial: String(nick).slice(0, 1), text, meta, likes };
}
function buildCommunityFeed(p, r) {
  const nm = p.name, team = p.team;
  const outlet = pick(OUTLETS);
  const comm = pick(COMMUNITIES);
  const lvl = (r && r.levelLabel) || phaseName(p);
  const b = r && r.b, q = r && r.q;
  const perf = r ? perfOf(b, q) : 0.45;
  const aw = (r && r.awardObjs) || [];
  const mega = aw.some(a => a.mega) || !!(r && r.godSeason);
  const major = aw.some(a => /MVP|사이영|최동원/.test(a.n));
  const champ = !!(r && r.champ);
  const finalName = r && r.final ? r.final.name : null;
  const aw0raw = r && r.awards && r.awards[0] ? String(r.awards[0]) : '';
  const aw0 = aw0raw.replace(/^[^\s]+\s/, '');
  const hr = b ? b.hr : 0, avg = b ? b.avg : 0, era = q ? q.era : 0, so = q ? q.so : 0;
  let headline;
  if (mega) headline = `[속보] ${nm}, 만장일치 MVP 수상… 역사에 남을 시즌`;
  else if (champ && r.final && r.final.mvp) headline = `${nm}, ${finalName} MVP 등극… ${team} 우승 이끌었다`;
  else if (champ && r.final) headline = `${team} ${finalName} 우승의 숨은 주역은 ${nm}이었다`;
  else if (major) headline = `${nm}, ${lvl} 최고의 선수로 우뚝… 개인상 휩쓸어`;
  else if (r && r.awards && r.awards.length) headline = `${nm}, ${aw0} 차지… 해냈다!`;
  else if (r && r.promotedTo) headline = `${nm}, ${r.promotedTo} 콜업! 더 높은 무대를 밟는다`;
  else if (perf >= 0.66) headline = b ? `${nm}, 타율 ${f3(avg)}·${hr}홈런… ${lvl} 주전 자리 굳히나` : `${nm}, ERA ${era.toFixed(2)}·${so}탈삼진… ${lvl} 주전 자리 굳히나`;
  else if (perf >= 0.42) headline = `${nm}, 무난한 시즌… 가능성은 확인했다`;
  else headline = `${nm}, 아쉬운 한 해… 출전 기회가 관건`;

  const comments = [];
  const commList = shuffle(COMMUNITIES.slice());
  if (commList[0] !== comm) { const ci = commList.indexOf(comm); if (ci > 0) { commList[ci] = commList[0]; commList[0] = comm; } }
  let cIdx = 0;
  const addC = (nick, tag, text, likes, metaSub, replies) => {
    const ci = cIdx;
    cIdx++;
    comments.push({
      nick, initial: String(nick).slice(0, 1), tag, tagText: TAG_TEXT[tag], text, likes,
      time: FEED_TIMES[ci % FEED_TIMES.length],
      meta: `${commList[ci % commList.length]} · ${metaSub}`, replies: replies || []
    });
  };
  const fan = `${team} 팬`;
  if (mega) {
    addC(FEED_NICKS[0], 'hype', `${nm} 진짜 미쳤다. 이건 뭐 반박 불가네 ㅋㅋ`, 100, fan, [
      commReply(REPLY_NICKS[0], '전원 1위라니 말이 안 나온다', '5분 전', 11)
    ]);
    addC(FEED_NICKS[3], 'hype', `올 시즌 ${nm} 경기 다시 보기 각이다`, 46, fan, []);
  } else if (champ && r.final) {
    addC(FEED_NICKS[4], 'warm', `${nm} 진짜 기특하네`, 100, fan, [
      commReply(REPLY_NICKS[1], '눈물 버튼', '11분 전', 11)
    ]);
    addC(FEED_NICKS[7], 'funny', `상대 팬들 ${finalName} 생중계 꼭 봐라 ㅋㅋ`, 1900, fan, []);
  } else if (major) {
    addC(FEED_NICKS[1], 'hype', `${nm} 폼 미쳤다. 작년이랑 다른 사람`, 46, fan, [
      commReply(REPLY_NICKS[0], '이 정도면 다음 시즌 연봉 두 배 각', '8분 전', 7)
    ]);
  } else if (perf >= 0.66) {
    addC(FEED_NICKS[5], 'warm', `${nm} 보면 꾸준함이 답이란 걸 느낀다`, 64, fan, [
      commReply(REPLY_NICKS[2], '올해 진짜 성장한 느낌', '12분 전', 9)
    ]);
  } else if (perf >= 0.42) {
    addC(FEED_NICKS[6], 'warm', `${nm}, 조금만 더 크면 진짜 스타 된다`, 38, fan, []);
  } else {
    const statTxt = b && q ? `타율 ${f3(avg)}·ERA ${era.toFixed(2)}` : b ? `타율 ${f3(avg)}` : `ERA ${era.toFixed(2)}`;
    addC(FEED_NICKS[8], 'cold', `${nm} ${statTxt}이면 아직 갈 길이 멀었다 ㅠㅠ`, 24, fan, [
      commReply(REPLY_NICKS[4], '그래도 나이 대비 가능성은 있지', '14분 전', 5)
    ]);
  }
  if (r && r.awards && r.awards.length && !mega) {
    addC(FEED_NICKS[9], 'hype', `${aw0} 축하한다! 이건 인정할 수밖에`, 72, fan, []);
  } else if (r && r.promotedTo) {
    addC(FEED_NICKS[2], 'hype', `${r.promotedTo} 콜업 축하! 이제부터 진짜 시작이다`, 58, fan, []);
  }
  if (champ) {
    addC(FEED_NICKS[3], 'funny', `${nm} 이름 영구 결번 가자 ㅋㅋ`, 310, fan, []);
  } else if (r && perf >= 0.42) {
    addC(FEED_NICKS[4], 'funny', `감독님 제발 ${nm} 선발 좀요. 제 혈압이 먼저 나갑니다`, 52, fan, []);
  } else {
    addC(FEED_NICKS[2], 'funny', '오늘도 벤치에서 경기 분석 중… 분석만 MVP급', 19, fan, []);
  }
  if ((!r || perf < 0.66) && !champ) addC(FEED_NICKS[5], 'warm', '이제 시작이지. 다음 시즌에 보여주자', 15, fan, []);
  return { outlet, comm, headline, season: r ? `${r.year} 시즌` : `${p.year} 시즌`, comments: comments.slice(0, 6) };
}
function previewFeed(p) {
  const nm = p.name, team = p.team;
  const outlet = pick(OUTLETS);
  const comm = pick(COMMUNITIES);
  const fan = `${team} 팬`;
  const c1 = p.position === 'pitcher' ? '첫 선발 등판이 기대된다' : '고교 1학년인데 프로에서도 통할 스윙이다';
  return {
    outlet, comm, season: `${p.year} 시즌`,
    headline: `${team} 신입 ${nm}, 벤치 끝자리에서 시작… 다음 스타는 누구?`,
    comments: [
      { nick: FEED_NICKS[0], initial: FEED_NICKS[0].slice(0, 1), tag: 'warm', tagText: TAG_TEXT.warm, text: `${nm} … 그 이름 기억해 두겠다`, likes: 32, time: '5분 전', meta: `${comm} · ${fan}`, replies: [commReply(REPLY_NICKS[1], c1, '8분 전', 6)] },
      { nick: FEED_NICKS[3], initial: FEED_NICKS[3].slice(0, 1), tag: 'funny', tagText: TAG_TEXT.funny, text: '벤치 워머에서 명예의 전당까지 가는 거 보여주자 ㅋㅋ', likes: 19, time: '12분 전', meta: `${comm} · ${fan}`, replies: [] },
      { nick: FEED_NICKS[5], initial: FEED_NICKS[5].slice(0, 1), tag: 'hype', tagText: TAG_TEXT.hype, text: '오버롤 45로 시작하는데 벌써 레전드 예약?', likes: 11, time: '26분 전', meta: `${comm} · ${fan}`, replies: [] }
    ]
  };
}

/* ================= full-screen flow rendering (auto / summary / decisions) ================= */
function renderFlow() {
  const el = $('flow'); if (!el) return;
  let html = '';
  if (draftReveal && !(state && state.result && state.result.needRoute)) { draftReveal = null; clearDraftRevealTimer(); }
  if (state && draftReveal) html = draftRevealHTML();
  else if (state && state.pending && state.pending.kind === 'auto') html = autoHTML();
  else if (state && state.pending && state.pending.kind === 'summary' && state.result) html = summaryHTML();
  else if (state && decisionOpen && hasAnyDecision()) html = decisionsHTML();
  if (!html) {
    el.classList.add('hidden'); el.innerHTML = '';
    if (document.body && document.body.classList) document.body.classList.remove('flow-open');
    clearAuto();
    return;
  }
  el.classList.remove('hidden'); el.innerHTML = html;
  if (document.body && document.body.classList) document.body.classList.add('flow-open');
  if (state && state.pending && state.pending.kind === 'auto') {
    paintAuto(state.pending.cur || 0);
    if (!state.pending.paused) startAutoAnim(); else clearAuto();
  } else clearAuto();
}
/* v5.1 — 드래프트 지명 중계 / MLB 국제 계약 오퍼 리빌 화면 */
function draftRevealHTML() {
  const rv = draftReveal; if (!rv || !rv.offer) return '';
  const o = rv.offer, p = state.p;
  const year = p.year;
  if (rv.stage !== 'reveal') {
    const isK = o.kind === 'kbo';
    return `<div class="flow-inner draft-wrap">
      <div class="draft-kicker">${year} ${isK ? 'KBO 신인 드래프트' : 'MLB 국제 계약 시장'}</div>
      <div class="draft-title">${isK ? '드래프트 지명 중계' : '국제 계약 오퍼 수신'}</div>
      <div class="draft-roll">
        <div class="draft-reel" aria-hidden="true"><span class="reel-tag">${isK ? 'KBO' : 'MLB'}</span><span class="reel-dots">● ● ● ● ●</span><span class="reel-tag">${year}</span></div>
        <div class="draft-wait" id="draftWait">두구두구… ${esc(p.name)} 선수 지명을 기다리는 중</div>
        <div class="draft-bar"><i></i></div>
      </div>
    </div>
    <div class="flow-foot"><div class="flow-foot-inner"><button class="skipping" data-action="draftRevealSkip">건너뛰기</button></div></div>`;
  }
  if (o.fail) {
    return `<div class="flow-inner draft-wrap">
      <div class="draft-kicker">${year} ${o.kind === 'kbo' ? 'KBO 신인 드래프트' : 'MLB 국제 계약'}</div>
      <div class="draft-card fail">
        <div class="draft-chiprow"><span class="draft-round">지명 없음</span></div>
        <div class="draft-hero">${o.kind === 'kbo' ? '아쉽게도 이번 드래프트에서 지명을 받지 못했습니다.' : '해외 구단과의 계약 협상이 결렬됐습니다.'}</div>
        <p class="draft-desc">${o.kind === 'kbo' ? '다음 길(대학 진학 · 독립리그)을 다시 골라 프로 무대에 다시 도전할 수 있어요.' : '다른 길(KBO 신인 드래프트 · 대학 진학 · 독립리그)을 골라 주세요.'}</p>
      </div>
    </div>
    <div class="flow-foot"><div class="flow-foot-inner"><button data-action="draftRevealFail">다른 길 고르기 →</button></div></div>`;
  }
  const isK = o.kind === 'kbo';
  const top = isK && o.overallPick === 1;
  const chips = isK
    ? `<span class="ct-chip ${top ? 'hot' : ''}">제 ${o.round}라운드</span><span class="ct-chip">전체 ${o.overallPick}순위</span><span class="ct-chip">${esc(o.roundLabel)}</span><span class="ct-chip">4년</span><span class="ct-chip">연봉 ${esc(moneyText(p, o.salary))}</span>`
    : `<span class="ct-chip hot">계약금 ${esc(usdText(o.salary))}</span><span class="ct-chip">3년</span><span class="ct-chip">${esc(o.levelName || '루키리그')}</span>`;
  return `<div class="flow-inner draft-wrap">
    <div class="draft-kicker">${year} ${isK ? 'KBO 신인 드래프트' : 'MLB 국제 계약 오퍼'}</div>
    <div class="draft-card ${top ? 'legend' : ''}">
      <div class="draft-chiprow"><span class="draft-round">${isK ? `제 ${o.round}라운드 · 전체 ${o.overallPick}순위` : 'MLB 국제 계약'}</span><span class="draft-type">${isK ? o.roundLabel : '루키리그 계약'}</span></div>
      <div class="draft-team">${emblemHTML(o.team, 'emb big')}<div><small>${isK ? '지명 구단' : '계약 구단'}</small><b>${esc(o.team)}</b></div></div>
      <div class="draft-hero">${top ? '🏆 전체 1순위 지명!!' : (isK ? `${esc(p.name)}, 지명!` : `${esc(p.name)}, 국제 계약 성사!`)}</div>
      <div class="ct-chips">${chips}</div>
      <div class="ct-quote"><small>${isK ? '스카우트 한줄평' : '국제 스카우트 한줄평'}</small><p>“${esc(o.scoutLine || '')}”</p></div>
    </div>
    <p class="draft-desc">계약서를 확인하고 서명하면 ${isK ? `${esc(o.team)} ${p.phase === 'indie' ? '입단' : '입단'}이 확정됩니다.` : `${esc(o.team)} 입단이 확정됩니다.`}</p>
  </div>
  <div class="flow-foot"><div class="flow-foot-inner"><button data-action="draftRevealContract">계약서 확인 →</button></div></div>`;
}
function autoHTML() {
  const pd = state.pending, r = state.result, p = state.p;
  const yearTxt = r ? String(r.year) : String(p.year);
  const teamTxt = r ? r.team : p.team;
  const stops = `<div class="auto-stops"><span class="auto-stop ${pd.momentIdx >= 1 ? 'done' : ''}">전반기 상황 카드</span><span class="auto-stop ${pd.stage !== 'moments' ? 'done' : ''}">후반기 상황 카드</span><span class="auto-stop ${pd.climaxChoice ? 'done' : (pd.stage === 'climax' ? 'now' : '')}">결승 승부처</span></div>`;
  return `<div class="flow-inner">
    <div class="auto-wrap">
      <div class="auto-label">${esc(yearTxt)} 시즌 · ${esc(teamTxt)}</div>
      <div class="auto-status" id="autoStatus">${esc(autoStatusText(r, autoFracOf(pd)))}</div>
      <div class="auto-track"><i class="auto-fill" id="autoFill"></i></div>
      <div class="auto-count" id="autoCount">0경기 / ${pd.total}경기</div>
      ${stops}
      <div class="auto-ms" id="autoMs"></div>
      <div class="auto-picks" id="autoPicks"></div>
    </div>
  </div>
  <div class="flow-foot"><div class="flow-foot-inner"><button class="skipping" data-action="skipAuto">건너뛰기(자동)</button></div></div>`;
}
function summaryHTML() {
  const r = state.result, p = state.p;
  if (!r) return '';
  const dOvr = r.newOvr - r.prevOvr;
  const dCls = dOvr > 0 ? 'up' : dOvr < 0 ? 'down' : 'flat';
  const dTxt = (dOvr > 0 ? '+' : '') + dOvr;
  const rel = relevantKeys(p);
  const focusKeys = (state.focus || []).filter(k => rel.includes(k)).slice(0, 2);
  const rows = [];
  if (r.b && r.q) rows.push(['출전', `${r.b.gp}경기 (타격) · ${r.q.g}경기 (투구)`]);
  else if (r.b) rows.push(['출전', `${r.b.gp}경기`]);
  else if (r.q) rows.push(['출전', `${r.q.g}경기${r.q.gs ? ' · 선발 ' + r.q.gs : ''}`]);
  if (r.b) {
    rows.push(['타율 · 홈런 · 타점', `${f3(r.b.avg)} · ${r.b.hr}홈런 · ${r.b.rbi}타점`]);
    rows.push(['출루율 · 장타율', `${f3(r.b.obp)} · ${f3(r.b.slg)}`]);
  }
  if (r.q) {
    rows.push(['승 · 패', `${r.q.w}승 ${r.q.l}패`]);
    rows.push(['ERA · 탈삼진', `${r.q.era.toFixed(2)} · ${r.q.so}탈삼진`]);
    if (r.q.sv) rows.push(['세이브', `${r.q.sv}세이브`]);
  }
  rows.push(['종합 능력치', `${r.prevOvr} → ${r.newOvr} <i class="delta ${dCls}">${dTxt}</i>`]);
  focusKeys.forEach(k => {
    const d = (r.growth && r.growth.diffs && r.growth.diffs[k]) || 0;
    const dc = d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
    rows.push([`집중 · ${SKILL[k]}`, `${Math.round(getStat(p, k))} <i class="delta ${dc}">${d > 0 ? '+' : ''}${d}</i>`]);
  });

  // 대회 결과
  const comps = [];
  const pro = r.levelKey === 'KBO' || r.levelKey === 'MLB';
  if (pro) {
    const lgName = r.levelKey === 'MLB' ? '메이저리그' : 'KBO 1군';
    let res, cls = '';
    if (r.champ) { res = '우승'; cls = 'win'; }
    else if (r.playoff) res = '포스트시즌';
    else res = Math.round(r.teamWins / Math.max(1, r.games) * 100) + '%';
    comps.push(['🏟', lgName + ' 정규시즌', `${r.team} · ${r.games}경기 · ${r.teamWins}승 ${r.teamLosses}패`, res, cls]);
  } else {
    const res = r.champ ? '우승' : r.playoff ? '준우승' : Math.round(r.teamWins / Math.max(1, r.games) * 100) + '%';
    comps.push(['🏟', compLabel(r.levelKey), `${r.team} · ${r.games}경기 · ${r.teamWins}승 ${r.teamLosses}패`, res, r.champ ? 'win' : '']);
  }
  let finSafe = null, finMy = null, finOpp = null;
  if (r.final) {
    finSafe = sanitizeFinal(r.final, p.position !== 'pitcher');
    const fg0 = finSafe.games || [];
    finMy = Number.isFinite(seriesNum(finSafe.my)) ? finSafe.my : fg0.filter(g => g && g.win).length;
    finOpp = Number.isFinite(seriesNum(finSafe.oppW)) ? finSafe.oppW : fg0.filter(g => g && !g.win).length;
    comps.push(['🏆', finSafe.name || '결승', `vs ${finSafe.opp} · ${finMy}승 ${finOpp}패`, finSafe.champ ? '우승' : '준우승', finSafe.champ ? 'win' : '']);
  }
  if (r.nationalNote) {
    const won = /우승/.test(r.nationalNote);
    comps.push(['🌏', 'WBC 국가대표', won ? '대한민국 대표팀' : '대한민국 대표팀 · 4강 탈락', won ? '우승' : '4강', won ? 'win' : '']);
  }
  const compHTML = comps.map(([ic, nm, sub, res, cls]) =>
    `<div class="comp-row"><span class="comp-emblem">${ic}</span><div class="comp-info"><b>${esc(nm)}</b><small>${esc(sub)}</small></div><span class="comp-res ${cls}">${esc(res)}</span></div>`).join('');

  // 결승 카드
  let finalHTML = '';
  if (finSafe) {
    const f = finSafe;
    const emblem = nm => `<span class="emb">${esc(String(nm || '?').trim().slice(0, 1))}</span>`;
    const dia = '<svg class="fdiamond" viewBox="0 0 120 112" aria-hidden="true"><rect width="120" height="112" rx="14" fill="#e9f4ea"/><path d="M60 100 L14 58 Q60 22 106 58 Z" fill="#bfe3c2"/><path d="M60 96 L24 60 L60 38 L96 60 Z" fill="#d8b384"/><path d="M60 88 L36 62 L60 48 L84 62 Z" fill="#bfe3c2"/><ellipse cx="60" cy="66" rx="6" ry="2.6" fill="#c99b6a"/><rect x="57" y="64" width="6" height="2" rx="1" fill="#fff"/><polygon points="60,99 54,94 60,90 66,94" fill="#fff"/><polygon points="24,59 18,61 24,65 30,61" fill="#fff"/><polygon points="96,59 90,61 96,65 102,61" fill="#fff"/><polygon points="60,35 54,37 60,41 66,37" fill="#fff"/><circle cx="44" cy="78" r="3.2" fill="#2563eb"/><circle cx="76" cy="46" r="3.2" fill="#c0392b"/></svg>';
    finalHTML = `<div class="sum-sec"><h3>${esc(f.name || '결승')}</h3>
      <div class="finalecard">
        <div class="fbhead"><span class="fbchip">🏆 ${esc(f.name || '결승')}</span><span class="fbfull">FULL TIME</span></div>
        <h3>${esc(f.name || '결승')} · ${f.champ ? '우승!' : '준우승'}</h3>
        <div class="fbscore">
          <div class="fbside">${emblemHTML(r.team, 'emb')}<b>${esc(r.team)}</b></div>
          <div class="fbmid"><div class="fbnum">WIN ${finMy} : ${finOpp}</div><div class="fbsub">${f.champ ? '우승' : '준우승'} · 7전 4선승제</div></div>
          <div class="fbside">${emblemHTML(f.opp, 'emb')}<b>${esc(f.opp)}</b></div>
        </div>
        ${dia}
        <div class="fbstatus">${f.champ ? '🏆 마지막 아웃카운트! 우승이 확정됐습니다.' : '아쉽게 준우승 — 다음 시즌에 다시 도전합니다.'}</div>
        ${f.mvp ? `<div class="awards" style="justify-content:center"><span class="award mega">🏅 ${esc(f.name || '결승')} MVP</span></div>` : ''}
        <details class="fbg"><summary>경기별 명장면 보기 (${(f.games || []).length}경기)</summary>
          ${(f.games || []).map(g => `<div class="fbgame"><div class="fbl"><span class="gno">${g.no}차전</span><span class="gres ${g.win ? 'w' : 'l'}">${g.win ? '승' : '패'}</span><span class="gscore">${g.score[0]} : ${g.score[1]}</span></div><p>${esc(g.hero)}</p></div>`).join('')}
        </details>
      </div></div>`;
  }

  // 시즌의 순간
  const moments = [];
  if (r.climax) moments.push([`결승 승부처 · ${r.climax.place}`, `${r.climax.choice} → ${r.climax.out} — ${r.climax.fx}`, r.climax.resultedInWin ? (r.climax.tier >= 3 ? '역사에 남을 한 방!' : '우승을 부르는 선택') : (r.climax.tier >= 2 ? '아쉬운 마지막' : '뼈아픈 마지막 승부')]);
  (r.seasonPicks || []).forEach(x => moments.push([`시즌 중 · ${x.title}`, `${x.opt} — ${x.text}`, (x.chips || []).join(' · ')]));
  if (r.clamp) moments.push([`승부처 · ${r.clamp.place}`, `${r.clamp.highlight} — ${r.clamp.fx}`, r.clamp.tier === 3 ? '역사에 남을 한 방!' : '']);
  if (r.eventOutcome) moments.push([r.eventText || '시즌 중 사건', r.eventOutcome, '']);
  if (r.camp) moments.push(['스프링캠프', r.camp, '']);
  if (r.promoteNote) moments.push(['콜업', r.promoteNote, '']);
  if (r.injuryNote) moments.push(['부상', r.injuryNote, '']);
  if (r.nationalNote) moments.push(['국가대표', r.nationalNote, '']);
  if (r.ceremony) moments.push([r.champ ? `${compLabel(r.levelKey)} 우승` : '시상식', r.ceremony, '']);
  if (r.godSeason) moments.push(['신계 시즌', '역사에 남을 전설적인 한 해를 보냈다.', '신계 시즌 폭발']);
  const momentHTML = moments.slice(0, 7).map(([t, txt, tag]) =>
    `<div class="moment"><b>${esc(t)}</b><p>${esc(txt)}</p>${tag ? `<span class="mtag">${esc(tag)}</span>` : ''}</div>`).join('');

  const awHTML = (r.awards && r.awards.length)
    ? `<div class="awards">${r.awards.map(a => `<span class="award ${/만장일치/.test(a) ? 'mega' : ''}">${esc(cleanLegacyText(a))}</span>`).join('')}</div>`
    : '';

  return `<div class="flow-inner">
    <div class="sum-label">${esc(String(r.year))} ${esc(r.levelLabel || '')} 시즌이 끝났어요</div>
    <div class="sum-big">종합 능력치가<br><span class="hl">${r.newOvr}가 됐어요</span></div>
    <div class="sum-rows">${rows.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${v}</b></div>`).join('')}</div>
    <div class="sum-sec"><h3>대회 결과</h3>${compHTML}</div>
    ${finalHTML}
    ${awHTML ? `<div class="sum-sec"><h3>수상</h3>${awHTML}</div>` : ''}
    ${momentHTML ? `<div class="sum-sec"><h3>시즌의 순간</h3>${momentHTML}</div>` : ''}
  </div>
  <div class="flow-foot"><div class="flow-foot-inner"><button data-action="ackResult">확인</button></div></div>`;
}
function decisionsHTML() {
  const head = decisionHeadline();
  const rows = decisionRows();
  const list = rows.map((row, i) =>
    `<button type="button" class="dec-row" data-decrow="${i}"><span class="d-ico">${esc(row.icon || '›')}</span><span class="d-body"><b>${esc(row.title)}</b><small>${esc(row.sub || '')}</small></span><span class="chev">›</span></button>`).join('');
  return `<div class="flow-inner with-head">
    <button type="button" class="flow-back" data-action="closeFlow" aria-label="뒤로">←</button>
    <div class="dec-kicker">${esc(head.kicker)}</div>
    <div class="dec-title">${esc(head.title)}</div>
    <div class="dec-desc">${esc(head.desc)}</div>
    <div class="dec-card">
      <div class="dec-head"><b>고를 수 있는 길</b><span>${rows.length}개</span></div>
      ${list || '<p class="muted" style="padding:8px 4px">선택할 수 있는 길이 없습니다.</p>'}
    </div>
  </div>`;
}

/* ================= render: home slots ================= */
function renderHomeSlots() {
  const el = $('saveCards'); if (!el) return;
  el.innerHTML = slots.map((s, i) => s ? `
    <div class="savecard"><div><b>${esc(s.name)}</b><small>${esc(s.stage)} · ${esc(s.team || '')} · ${s.stage === '진로 선택' ? `${s.year - 1} 시즌 완료` : `${s.year} 시즌`} · OVR ${s.ovr}</small></div>
    <button data-load="${i}">이어하기</button></div>` :
    `<div class="savecard empty"><div><b>슬롯 ${i + 1}</b><small>비어 있음</small></div><button class="dark" data-newslot="${i}">새 선수</button></div>`).join('');
}

/* ================= render: game (tabbed) ================= */
const TAB_TITLES = { home: '벤치에서 메이저리그까지', feed: '언론·팬 반응', season: '시즌', player: '선수', records: '기록', admin: '관리' };
const ICONS = {
  bars: '<svg viewBox="0 0 24 24"><rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="6" width="4" height="14" rx="1"/><rect x="16" y="9" width="4" height="11" rx="1"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><rect x="4" y="12" width="4" height="8" rx="1"/><rect x="10" y="6" width="4" height="14" rx="1"/><rect x="16" y="9" width="4" height="11" rx="1"/></svg>',
  trend: '<svg viewBox="0 0 24 24"><path d="M3 17l6-6 4 4 8-8h-4V5h6v6h-2V8.4l-8 8-4-4-4 4z"/></svg>',
  flag: '<svg viewBox="0 0 24 24"><path d="M5 3h2v18H5zm4 1h11l-2 4 2 4H9z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24"><path d="M7 3h10v3h3v3a4 4 0 0 1-4 4h-.4A6 6 0 0 1 13 16.8V19h3v2H8v-2h3v-2.2A6 6 0 0 1 8.4 13H8a4 4 0 0 1-4-4V6h3z"/></svg>'
};
function leagueSub(p) {
  if (p.phase === 'retired') { const h = p.hist && p.hist[p.hist.length - 1]; return h && h.level ? h.level : '은퇴'; }
  if (p.phase === 'pro') return p.league === 'MLB' ? '메이저리그' : 'KBO 1군';
  if (p.phase === 'minor') return (p.league === 'MLB' ? 'MLB ' : 'KBO ') + (p.levelName || '마이너리그');
  if (p.phase === 'route') {
    const h = p.hist && p.hist[p.hist.length - 1];
    const lv = h && h.level ? String(h.level) : '';
    if (/고교/.test(lv)) return '고교 대회';
    if (/대학/.test(lv)) return '대학 리그';
    if (/독립/.test(lv)) return '독립리그';
    if (/퓨처스/.test(lv)) return 'KBO 퓨처스리그';
    if (/메이저리그/.test(lv)) return '메이저리그';
    if (/1군/.test(lv)) return 'KBO 1군';
    if (lv) return lv;
    return '리그';
  }
  return seasonCfg(p).label;
}
/* v5.1 — 진로 대기(route) 중에는 지난 시즌 연도/팀을 그대로 보여 준다 (다음 해로 미리 넘어가지 않게) */
function displayYear(p) { return p.phase === 'route' ? p.year - 1 : p.year; }
function headerSubText(p) {
  if (p.phase === 'route') return `${p.year - 1} 시즌 완료 · 다음 진로 대기`;
  return `${p.year} 시즌 · ${p.team}`;
}
/* v5.1 — 홈 프로필 카드 3열 기록: 1군 데뷔 전엔 아마/마이너/퓨처스 누적 기록을 단계 라벨로 표시 */
function careerStatsView(p) {
  const t = p.totals || {}, hist = Array.isArray(p.hist) ? p.hist : [];
  const proStarted = (p.phase === 'pro' || p.phase === 'retired') && (Number(t.games) > 0 || Number(t.seasons) > 0);
  let label = '아마 경기';
  if (p.phase === 'minor') label = p.league === 'KBO' ? '퓨처스 경기' : '마이너 경기';
  else if (p.phase === 'pro' || (p.phase === 'retired' && proStarted)) label = '통산 경기';
  else if (p.phase === 'route') {
    const h = hist[hist.length - 1];
    const lv = h && h.level ? String(h.level) : '';
    if (/퓨처스/.test(lv)) label = '퓨처스 경기';
    else if (/루키|싱글|더블|트리플|메이저리그/.test(lv)) label = '마이너 경기';
    else label = '아마 경기';
  }
  let games = 0, hr = 0, rbi = 0, w = 0, so = 0;
  if (proStarted) {
    games = Number(t.games) || 0; hr = Number(t.hr) || 0; rbi = Number(t.rbi) || 0; w = Number(t.w) || 0; so = Number(t.so) || 0;
  } else {
    hist.forEach(h => {
      if (!h) return;
      if (h.b) { games += Number(h.b.gp) || 0; hr += Number(h.b.hr) || 0; rbi += Number(h.b.rbi) || 0; }
      if (h.q) { games += Number(h.q.g) || 0; so += Number(h.q.so) || 0; w += Number(h.q.w) || 0; }
    });
  }
  const cap = label === '통산 경기' ? '프로 통산' : label === '퓨처스 경기' ? '퓨처스리그 누적' : label === '마이너 경기' ? '마이너리그 누적' : '아마추어 누적';
  return { label, games, hr, rbi, w, so, cap };
}
function fmtLikes(n) {
  n = Number(n) || 0;
  if (n >= 1000) return (Math.round(n / 100) / 10).toFixed(1).replace(/\.0$/, '') + '천';
  return String(n);
}
function renderGameHeader() {
  const p = state.p;
  const t = $('gTitle'); if (t) t.textContent = TAB_TITLES[navKey] || TAB_TITLES.home;
  const sub = $('gSub');
  if (sub) sub.textContent = navKey === 'home' ? headerSubText(p) : '';
  applyTheme(currentTheme());
}
function renderHomeTab() {
  const el = $('tab-home'); if (!el) return;
  const p = state.p, t = p.totals || {};
  const icon = avatarHTML(p);
  const delta = Number(p.lastDeltaOvr || 0);
  const hasHist = p.hist && p.hist.length > 0;
  const dCls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const dHtml = hasHist
    ? (delta === 0 ? `<div class="pdelta flat">지난 시즌과 동일</div>` : `<div class="pdelta ${dCls}">지난 시즌보다 ${delta > 0 ? '+' : ''}${delta}</div>`)
    : `<div class="pdelta flat">첫 시즌을 앞두고 있어요</div>`;
  const sv = careerStatsView(p);
  let stats3;
  if (p.position === 'pitcher') stats3 = [[sv.label, sv.games], ['승', sv.w], ['탈삼진', sv.so]];
  else if (p.position === 'two') stats3 = [[sv.label, sv.games], ['홈런', sv.hr], ['탈삼진', sv.so]];
  else stats3 = [[sv.label, sv.games], ['홈런', sv.hr], ['타점', sv.rbi]];

  const items = [];
  const r = state.result;
  const kind = currentDecisionKind();
  const retired = p.phase === 'retired';
  if (retired) {
    items.push({ icon: 'trophy', title: '커리어 카드 보기', sub: '은퇴 — 인생 이야기를 정리했어요', dot: true, action: 'showEnding' });
  } else if (kind === 'route') {
    items.push({ icon: 'flag', title: '다음 진로가 기다려요', sub: '고를 수 있는 길을 골라 주세요', dot: true, action: 'openDecisions' });
  } else if (hasBlockingDecision()) {
    const map = {
      fa: ['FA 계약 제안이 왔어요', '계약할 팀을 골라 주세요'],
      trade: ['트레이드 제안이 왔어요', '이적할지 결정해 주세요'],
      posting: ['MLB 포스팅 제안이 왔어요', '도전할지 결정해 주세요'],
      retire: ['마지막 선택이 기다려요', `${p.age}세 — 한 시즌 더? 은퇴?`]
    };
    const m = map[kind] || ['다음 진로가 기다려요', '결정을 기다리고 있어요'];
    items.push({ icon: 'flag', title: m[0], sub: m[1], dot: true, action: 'openDecisions' });
  } else {
    items.push({ icon: 'bars', title: '다음 시즌 진행하기', sub: `${p.year} 시즌 · ${p.team}`, dot: true, action: 'startSeason' });
  }
  if (r && !r.stub && !retired) {
    items.push({ icon: 'chart', title: '시즌 결과가 나왔어요', sub: `${r.year} 시즌 · ${r.levelLabel || ''} · ${r.team}`, dot: false, action: 'showSummary' });
  }
  if (r && r.transition && !retired) {
    const ev = EVENTS.find(e => e.id === r.transition.id);
    items.push({ icon: 'trend', title: '전환점이 찾아왔어요', sub: ev ? ev.title : r.transition.title, dot: true, action: 'openDecisions' });
  }
  if (!retired) {
    items.push({ icon: 'trend', title: '집중 육성 중', sub: (state.focus || []).map(k => SKILL[k]).join(', ') || '없음', dot: false, action: 'openFocusSheet' });
  }
  el.innerHTML = `
    <div class="card profile">
      <div class="prow">
        <div class="avatar">${icon}</div>
        <div class="pinfo">
          <div class="pname"><span>${esc(p.name)}</span> · ${emblemHTML(p.team)} <span>${esc(p.team)}</span> · ${p.age}세</div>
          <div class="povr">종합 능력치 <b>${p.overall}</b></div>
          ${dHtml}
        </div>
      </div>
      <div class="pdiv"></div>
      <div class="pstatcap">${esc(sv.cap)}</div>
      <div class="pstats3">${stats3.map(([l, v]) => `<div><small>${esc(l)}</small><b>${Number(v) || 0}</b></div>`).join('')}</div>
    </div>
    <div class="card todocard">
      <h2>확인할 일</h2>
      ${items.map(it => `<button type="button" class="todoitem" data-action="${it.action}"><span class="ticon">${ICONS[it.icon] || ICONS.bars}</span><span class="tbody"><b>${esc(it.title)}${it.dot ? '<i class="dot"></i>' : ''}</b><small>${esc(it.sub)}</small></span><span class="chev">›</span></button>`).join('')}
    </div>
    <button type="button" class="rankcard" data-action="openStandings">
      <span class="emb-inline trophy-emb">🏆</span>
      <span class="rbody"><b>리그 순위</b><small>${displayYear(p)} · ${esc(leagueSub(p))}</small></span>
      <span class="chev" style="color:var(--muted)">›</span>
    </button>
    ${retired ? '' : `<button type="button" class="retirebtn" data-action="retireAsk">지금 은퇴하기</button>`}
  `;
}
function renderFeedTab() {
  const el = $('tab-feed'); if (!el) return;
  const p = state.p, r = state.result;
  const feed = (r && r.feed) || previewFeed(p);
  const media = `<div class="media-card"><div class="media-top"><span class="media-badge">${esc(String(feed.outlet || '스').slice(0, 1))}</span><span>${esc(feed.outlet)} · 기사</span></div><div class="media-headline">${esc(feed.headline)}</div></div>`;
  const cs = (feed.comments || []).map(c => `
    <div class="comment">
      <span class="c-av">${esc(c.initial || '?')}</span>
      <div class="c-body">
        <div class="c-top"><span class="c-nick">${esc(c.nick)}</span><span class="ctag ${c.tag}">${esc(c.tagText)}</span></div>
        <div class="c-text">${esc(c.text)}</div>
        <div class="c-meta"><span>${esc(c.meta)} · ${esc(c.time || '5분 전')}</span><span class="c-likes">♡ ${esc(fmtLikes(c.likes))}</span></div>
        ${(c.replies && c.replies.length) ? `<div class="replies">${c.replies.map(rp => `<div class="reply"><span class="r-av">${esc(rp.initial || '·')}</span><div class="r-body"><div class="r-nick">${esc(rp.nick)}</div><div class="r-text">${esc(rp.text)}</div><div class="r-meta"><span>${esc(rp.meta || '11분 전')}</span><span>♡ ${esc(fmtLikes(rp.likes || 0))}</span></div></div></div>`).join('')}</div>` : ''}
      </div>
    </div>`).join('');
  el.innerHTML = `<div class="card feedcard">
    <div class="card-title"><h2>언론·팬 반응</h2><small>${esc(feed.season || (p.year + ' 시즌'))}</small></div>
    ${media}${cs}
    <p class="feed-note">실제 매체·커뮤니티 이름을 빌린 게임 속 가상 반응이에요</p>
  </div>`;
}
function seasonDesc(p, cfg) {
  if (p.phase === 'school') return `고교 ${p.grade}학년, ${p.team} 공식 대회 시즌입니다. 주전 경쟁과 스카우트 평가를 통해 프로 진출 가능성을 높이세요.`;
  if (p.phase === 'college') return `대학 ${p.collegeYear}학년 리그 시즌. 대학 무대 성적은 드래프트 평가에 반영됩니다.`;
  if (p.phase === 'indie') return '독립리그 시즌입니다. 좋은 성적을 내면 다시 프로 스카우트의 눈에 들 수 있습니다.';
  if (p.phase === 'minor') return `${p.levelName} 시즌입니다. 좋은 성적을 내면 상위 레벨 또는 1군 콜업 기회를 얻습니다.`;
  if (p.phase === 'pro') return `${p.league === 'MLB' ? '메이저리그' : 'KBO 1군'} 정규시즌입니다. 성적에 따라 개인상, 포스트시즌, 재계약과 이적 시장의 평가가 달라집니다.`;
  return '시즌을 준비하세요.';
}
function renderSeasonTab() {
  const el = $('tab-season'); if (!el) return;
  const p = state.p;
  if (p.phase === 'retired') {
    el.innerHTML = `<div class="card"><h2>은퇴</h2><p class="muted">선수 생활이 끝났습니다. 커리어 카드를 확인해 보세요.</p><button class="wide" data-action="showEnding">은퇴 커리어 카드 보기</button></div>`;
    return;
  }
  if (hasAnyDecision()) {
    const head = decisionHeadline(), n = decisionRows().length;
    el.innerHTML = `<div class="card"><div class="dec-kicker">${esc(head.kicker)}</div><div class="dec-title" style="font-size:26px;margin:4px 0 8px">${esc(head.title)}</div><p class="muted">${esc(head.desc)}</p><p class="muted">고를 수 있는 길 · ${n}개</p><button class="wide" data-action="openDecisions">다음 진로 보기 →</button></div>`;
    return;
  }
  const cfg = seasonCfg(p);
  const trs = Object.entries(TRAININGS).filter(([, t]) => t.who.includes(p.position)).map(([id, t]) =>
    `<button type="button" class="action" data-train="${id}" ${p.training <= 0 ? 'disabled' : ''}><b>${t.icon} ${t.label}</b><small>${t.desc}</small></button>`).join('');
  const focusTxt = (state.focus || []).map(k => SKILL[k]).join(' · ') || '없음';
  el.innerHTML = `<div class="card">
    <div class="card-title"><h2>${p.year} 시즌 준비</h2><small>${esc(cfg.label)} · ${esc(p.team)}</small></div>
    <p class="muted">${esc(seasonDesc(p, cfg))}</p>
    <div class="pills">
      <span class="pill">훈련 ${p.training}/2</span>
      <span class="pill">집중 육성 ${esc(focusTxt)}</span>
      <span class="pill">컨디션 ${Math.round(p.condition)}</span>
      <span class="pill ${p.fatigue > 65 ? 'red' : 'green'}">피로 ${Math.round(p.fatigue)}</span>
    </div>
    <div class="actions">${trs}</div>
    <button class="big wide" data-action="startSeason">${p.year} 시즌 진행하기 →</button>
    <p class="muted center" style="margin-top:8px">누르면 스프링캠프부터 시즌 결산까지 자동으로 진행됩니다.</p>
    ${(state.result && !state.result.stub) ? `<button class="dark wide" data-action="showSummary">지난 시즌 결산 다시 보기</button>` : ''}
  </div>`;
}
function renderPlayerTab() {
  const el = $('tab-player'); if (!el) return;
  const p = state.p;
  const keys = relevantKeys(p);
  const diffs = p.lastDiffs || {};
  const skillRows = keys.map(k => {
    const v = Math.round(getStat(p, k));
    const focus = (state.focus || []).includes(k);
    const d = Number(diffs[k] || 0);
    const dcls = d > 0 ? 'up' : d < 0 ? 'down' : 'flat';
    return `<div class="skill-row ${focus ? 'focus' : ''}"><span class="sk-name">${SKILL[k]}</span><span class="sk-track"><i style="width:${clamp(v, 0, 100)}%"></i></span><span class="sk-val">${v}<span class="sk-delta ${dcls}">${d !== 0 ? (d > 0 ? '+' : '') + d : ''}</span></span></div>`;
  }).join('');
  let drill;
  if (p.position === 'two') {
    const bAvg = BAT_KEYS.reduce((s, k) => s + p.bat[k], 0) / 6;
    const pAvg = PIT_KEYS.reduce((s, k) => s + p.pit[k], 0) / 6;
    const prog = clamp(Math.round(((bAvg + pAvg) / 2 - 30) / 69 * 100), 0, 100);
    drill = { title: '이도류 밸런스', desc: '타격과 투구의 균형이 잡히면 양쪽 모두 강해져요', prog, sub: prog < 45 ? '아직은 한쪽이 더 편해요' : prog < 80 ? '마운드와 타석의 균형이 잡혀가요' : '완벽한 이도류 밸런스!' };
  } else if (p.position === 'pitcher') {
    const prog = clamp(Math.round(((p.pit.break + p.pit.movement) / 2 - 30) / 69 * 100), 0, 100);
    drill = { title: '새 구종 숙련도', desc: '변화구와 무브먼트가 오르면 결정구가 생겨요', prog, sub: prog < 45 ? '아직은 구종이 단순해요' : prog < 80 ? '결정구가 손에 익어가요' : '완벽한 결정구를 갖췄어요' };
  } else {
    const prog = clamp(Math.round(((p.bat.eye + p.bat.speed) / 2 - 30) / 69 * 100), 0, 100);
    drill = { title: '스위치히터 · 선구안 특훈', desc: '선구안과 주력이 오르면 타석에서 더 여유로워져요', prog, sub: prog < 45 ? '아직은 한쪽 타격이 편해요' : prog < 80 ? '양타석 감각이 붙고 있어요' : '스위치히터 완성 단계!' };
  }
  const salaryTxt = p.salary ? moneyText(p, p.salary) : ((p.phase === 'pro' || p.phase === 'minor') ? '0원' : '아마추어');
  const contractTxt = (p.phase === 'pro' || p.phase === 'minor') ? `${p.contract || 0}년` : '—';
  const valTxt = moneyText(p, marketSalary(p));
  el.innerHTML = `
  <div class="card profcard">
    <div class="prow">
      <div class="avatar">${avatarHTML(p)}</div>
      <div class="pinfo">
        <div class="pname"><span>${esc(p.name)}</span> · ${emblemHTML(p.team)} <span>${esc(p.team)}</span></div>
        <div class="profsub">${esc(p.role)} · ${p.age}세 · ${esc(phaseName(p))}</div>
      </div>
      <button type="button" class="dark tiny profbtn" data-action="openProfileSheet">프로필 변경</button>
    </div>
  </div>
  <div class="card">
    <div class="card-title"><h2>능력치</h2><small>파란색은 집중 육성</small></div>
    ${skillRows}
  </div>
  <div class="card">
    <div class="drill-title">${esc(drill.title)}</div>
    <p class="drill-desc">${esc(drill.desc)}</p>
    <div class="drill-track"><i style="width:${drill.prog}%"></i></div>
    <div class="drill-sub">${esc(drill.sub)}</div>
  </div>
  <div class="card infocard">
    <div class="card-title"><h2>선수 정보</h2></div>
    <div class="kv"><span>소속</span><b>${esc(p.team)}</b></div>
    <div class="kv"><span>단계</span><b>${esc(phaseName(p))}${p.phase === 'minor' ? ' · ' + esc(p.league) : ''}</b></div>
    <div class="kv"><span>신체</span><b>${p.height || '-'}cm · ${p.weight || '-'}kg</b></div>
    <div class="kv"><span>연봉</span><b>${esc(salaryTxt)}</b></div>
    <div class="kv"><span>추정 가치</span><b>${esc(valTxt)}</b></div>
    <div class="kv"><span>병역</span><b>${p.militaryExempt ? '면제' : '미필'}</b></div>
    <div class="kv"><span>성장 유형</span><b>${esc(GROWTH_TRAITS[p.trait.growth].name)}</b></div>
    <div class="kv"><span>계약 잔여</span><b>${esc(contractTxt)}</b></div>
  </div>
  <button type="button" class="dark wide" data-action="openFocusSheet">집중 육성 변경</button>`;
}
function renderRecordsTab() {
  const el = $('tab-records'); if (!el) return;
  const p = state.p, c = p.totals;
  const avg = c.ab ? f3(c.h / c.ab) : '—';
  const era = c.ip ? (c.er * 9 / c.ip).toFixed(2) : '—';
  const best = p.hist.reduce((a, h) => (!a || (h && h.ovr > a.ovr) ? h : a), null);
  const bestSeason = best ? `${best.year} (${best.level} · OVR ${best.ovr})` : '—';
  const clubs = {}; p.hist.forEach(h => { if (h && h.team) clubs[h.team] = (clubs[h.team] || 0) + 1; });
  const clubEntries = Object.entries(clubs).sort((a, b) => b[1] - a[1]);
  const maxC = clubEntries.length ? clubEntries[0][1] : 1;
  const maxSal = p.maxSalary || p.salary || 0;
  const row = (k, v) => `<div class="kv"><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
  const lines = [];
  lines.push(row('등번호', p.number != null ? '#' + p.number : '—'));
  lines.push(row('최고 능력치', `${p.peakOvr}`));
  lines.push(row('최고의 시즌', bestSeason));
  lines.push(row('프로 시즌', `${c.seasons}시즌 · ${c.games}경기`));
  lines.push(row('우승', `${c.titles}회`));
  lines.push(row('개인상', `MVP ${c.mvp} · GG ${c.gg} · 올스타 ${c.allstar}`));
  lines.push(row('국가대표 우승', `${c.natTitles || 0}회`));
  if (c.ab) lines.push(row('통산 타격', `${avg} · ${c.hr}홈런 · ${c.rbi}타점`));
  if (c.ip) lines.push(row('통산 투구', `${c.w}승 ${c.l}패 · ERA ${era} · ${c.so}탈삼진`));
  lines.push(row('최고 연봉', maxSal ? moneyText(p, maxSal) : '—'));
  const clubsHtml = clubEntries.length
    ? clubEntries.map(([n, k]) => `<div class="clubbar"><div class="cbhead"><span class="cbname">${emblemHTML(n)} ${esc(n)}</span><b>${k}시즌</b></div><div class="cbtrack"><i style="width:${Math.round(k / maxC * 100)}%; background:${esc(teamColors(n).primary)}"></i></div></div>`).join('')
    : '<p class="muted">아직 뛴 구단이 없습니다.</p>';
  const aw = Array.from(new Set(p.trophies || [])).filter(t => typeof t === 'string' && !isBogusMsg(t));
  const awHtml = aw.length
    ? `<div class="awards">${aw.map(a => `<span class="award ${/만정일치|명예의 전당|월드시리즈|한국시리즈|WBC|만장일치/.test(a) ? 'mega' : ''}">${esc(a)}</span>`).join('')}</div>`
    : '<p class="muted">아직 수상 내역이 없습니다.</p>';
  const histHtml = p.hist.length
    ? p.hist.slice().reverse().map(h => h ? `<div class="hrow"><div class="hrtop"><b>${h.year} · ${esc(h.level)}</b><span>OVR ${h.ovr}</span></div><small>${esc(h.team)} · ${h.wins}승 ${h.losses}패 · ${esc(h.summary)}</small>${h.awards && h.awards.length ? `<div class="awards">${h.awards.map(a => `<span class="award">${esc(a)}</span>`).join('')}</div>` : ''}</div>` : '').join('')
    : '<p class="muted">아직 시즌 기록이 없습니다.</p>';
  const sc = legacyScore(p), tr = endingTier(p), pg = endingProgress(p);
  const storyHtml = p.story.length
    ? `<div class="storyline">${p.story.slice(-8).map(s => `<div class="sy">${s.year} · ${s.age}세</div><p>${esc(s.text)}</p>`).join('')}</div>`
    : '<p class="muted">아직 이야기가 없습니다.</p>';
  el.innerHTML = `
    <div class="card"><h2>커리어 기록</h2><div class="kvlist">${lines.join('')}</div></div>
    <div class="card"><h2>뛰었던 구단</h2>${clubsHtml}</div>
    <div class="card"><h2>수상 내역</h2>${awHtml}</div>
    <div class="card"><h2>시즌별 기록</h2>${histHtml}</div>
    <div class="card"><h2>커리어 하이라이트</h2>
      <div class="kv"><span>레거시 점수</span><b>${sc}점</b></div>
      <div class="kv"><span>현재 등급</span><b>${esc(tr.name)}</b></div>
      <div class="kv"><span>다음 등급까지</span><b>${pg.next ? `${esc(pg.next)} (${pg.need}점 남음)` : '최고 등급'}</b></div>
      <div class="kv"><span>만장일치 MVP</span><b>${c.ballon}</b></div>
      ${storyHtml}
    </div>
    <button type="button" class="dark wide" data-action="showEnding">커리어 카드 미리 보기</button>`;
}
function renderGame() {
  if (!state) return;
  const p = state.p;
  p.overall = calcOvr(p);
  if (!state.god) state.god = { season: false, always: false, noAging: false, injuryImmune: false, teamStr: {} };
  if (!state.god.teamStr || typeof state.god.teamStr !== 'object') state.god.teamStr = {};
  const allowed = ['home', 'feed', 'season', 'player', 'records'].concat(state.admin ? ['admin'] : []);
  if (allowed.indexOf(navKey) < 0) navKey = 'home';
  const navAdminBtn = $('navAdmin'); if (navAdminBtn) navAdminBtn.classList.toggle('hidden', !state.admin);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.nav === navKey));
  ['home', 'feed', 'season', 'player', 'records', 'admin'].forEach(t => { const el = $('tab-' + t); if (el) el.classList.toggle('hidden', t !== navKey); });
  renderGameHeader();
  if (navKey === 'home') renderHomeTab();
  else if (navKey === 'feed') renderFeedTab();
  else if (navKey === 'season') renderSeasonTab();
  else if (navKey === 'player') renderPlayerTab();
  else if (navKey === 'records') renderRecordsTab();
  else if (navKey === 'admin') renderAdminPanel();
  renderFlow();
}

/* ================= small sheets (focus / standings / settings) ================= */
function openFocusSheet() {
  if (!state) return;
  if (hasBlockingDecision() || (state.pending && state.pending.kind === 'auto')) { toast('지금은 바꿀 수 없어요.'); return; }
  focusDraft = (state.focus || []).slice(0, 2);
  const keys = relevantKeys(state.p);
  openSheet({
    title: '집중 육성 변경', desc: '최대 2개까지 고를 수 있어요. 고른 능력치는 훈련과 시즌 성장에서 큰 폭으로 자라요.',
    body: `<div class="sheet-opts focus-select">${keys.map(k => `<button type="button" class="sheet-opt ${focusDraft.includes(k) ? 'selected' : ''}" data-focusopt="${k}"><b>${SKILL[k]}</b><small>${getStat(state.p, k)}</small><span class="fr-check">✓</span></button>`).join('')}</div>`,
    cancelText: '닫기', okText: '선택하기',
    onOk: () => {
      if (focusDraft.length) {
        state.focus = focusDraft.slice(0, 2);
        save(); renderGame();
        toast(`집중 육성: ${state.focus.map(k => SKILL[k]).join(', ')}`);
      }
    },
    onCancel: () => {}
  });
}
function openStandings() {
  if (!state) return;
  const p = state.p;
  let body = '';
  if ((p.phase === 'pro' || p.phase === 'minor') && (p.league === 'KBO' || p.league === 'MLB')) {
    const arr = (p.league === 'MLB' ? MLB_TEAMS : KBO_TEAMS).map(([n]) => ({ n, s: teamStrength(p.league, n) })).sort((a, b) => b.s - a.s);
    body = `<div>${arr.map((t, i) => `<div class="stand-row ${t.n === p.team ? 'cur' : ''}"><span class="srank">${i + 1}</span><span class="sname">${esc(t.n)}</span><span class="sstr">${t.s.toFixed(3)}</span></div>`).join('')}</div>`;
  } else {
    const r = state.result;
    const wr = r ? Math.round(r.teamWins / Math.max(1, r.games) * 100) : null;
    body = `<p class="muted">${r ? `${r.year} 시즌 ${esc(r.team)}: ${r.teamWins}승 ${r.teamLosses}패 (승률 ${wr}%)${r.champ ? ' · 우승!' : r.playoff ? ' · 준우승' : ''}` : '아직 시즌을 치르지 않았어요. 시즌을 진행하면 순위가 표시돼요.'}</p>`;
  }
  openSheet({ title: '리그 순위', desc: `${displayYear(p)} · ${leagueSub(p)}`, body, cancelText: '닫기', hideOk: true });
}
/* v5.1 — 선수 탭 프로필 카드: 12종 아바타 재선택 + 기기 사진 업로드 + 기본 아바타 복귀 */
function openProfileSheet() {
  if (!state) return;
  const p = state.p;
  const avs = Array.from({ length: AV_COUNT }, (_, i) => `<button type="button" class="av ${!p.photo && resolveAvatarIdx(p.avatarIdx) === i ? 'selected' : ''}" data-profileav="${i}" aria-label="아바타 ${i + 1}">${avatarSVG(i, { team: p.team })}</button>`).join('');
  const body = `<div class="profprev"><div class="avatar profav">${avatarHTML(p)}</div><div><b>${esc(p.name)}</b><div class="muted">${p.photo ? '내 사진 사용 중' : `기본 아바타 ${resolveAvatarIdx(p.avatarIdx) + 1}번 · ${esc(p.team)} 컬러`}</div></div></div>
    <div class="photoline">
      <label class="uploadbtn"><input type="file" accept="image/*" id="playerPhotoInput" class="hidden">📷 내 사진 올리기</label>
      ${p.photo ? `<button type="button" class="chipbtn" data-action="profilePhotoReset">기본 아바타로 되돌리기</button>` : ''}
    </div>
    <div class="avgrid small">${avs}</div>
    <p class="muted" style="margin:8px 2px 0">사진은 기기 안에서 160×160 JPEG로 자동 압축돼 이 브라우저에만 저장돼요.</p>`;
  openSheet({ title: '프로필 변경', desc: '아바타를 다시 고르거나, 내 사진으로 프로필을 만들 수 있어요.', body, hideOk: true, cancelText: '닫기' });
}
function openSettings() {
  if (!state) return;
  openSheet({
    title: '설정', desc: `${state.p.name} · ${state.p.year} 시즌 · v5.1`,
    body: `<div class="sheet-opts">
      <button type="button" class="sheet-opt" data-action="save"><b>저장하기</b><span class="chev">›</span></button>
      <button type="button" class="sheet-opt" data-action="themeToggle"><b>테마 전환 (다크 · 라이트)</b><span class="chev">›</span></button>
      <button type="button" class="sheet-opt" data-action="exportSave"><b>세이브 파일 내보내기</b><span class="chev">›</span></button>
      <button type="button" class="sheet-opt" data-action="import"><b>저장 파일 불러오기</b><span class="chev">›</span></button>
      <button type="button" class="sheet-opt" data-action="home"><b>홈으로 (슬롯 목록)</b><span class="chev">›</span></button>
    </div>`,
    cancelText: '닫기', hideOk: true
  });
}

/* ================= admin god-view (관리 탭) ================= */
function adTeams() {
  return KBO_TEAMS.map(([n, s]) => ({ n, s, lg: 'KBO' })).concat(MLB_TEAMS.map(([n, s]) => ({ n, s, lg: 'MLB' })));
}
function promoThreshold(p) {
  if (p.phase === 'minor') {
    if (p.league === 'KBO') return '57+ (KBO 퓨처스리그 → 1군 · 압도적 OVR은 확정 콜업)';
    const th = [59, 64, 69, 74];
    return `${th[p.level] || 74}+ (${p.levelName || '마이너'} → 승격 · +10 초과 시 2단계, +20/OVR 90+ 시 3단계 점프)`;
  }
  return '—';
}
function ovrFormula(p) {
  if (p.position === 'batter') return '컨택×.24 + 파워×.22 + 선구안×.16 + 주력×.12 + 수비×.16 + 클러치×.10';
  if (p.position === 'pitcher') return '구속×.22 + 제구×.25 + 변화구×.20 + 스태미나×.10 + 위기관리×.13 + 무브먼트×.10';
  return '(타자 OVR + 투수 OVR) / 2 − 2';
}
function ensureAdminResult() {
  if (state.result) { if (state.result.ack == null) state.result.ack = true; return state.result; }
  const p = state.p;
  state.result = {
    year: p.year, age: p.age, levelLabel: phaseName(p), levelKey: levelKey(p), team: p.team, games: seasonCfg(p).games,
    teamWins: 0, teamLosses: 0, playoff: false, champ: false, shareLabel: '—', share: 0, b: null, q: null,
    awards: [], awardObjs: [], growth: { before: p.overall, after: p.overall, diffs: {}, pts: 0 }, prevOvr: p.overall, newOvr: p.overall,
    camp: null, eventText: null, eventOutcome: null, clamp: null, climax: null, seasonPicks: [], injuryNote: '', reactions: [], summary: '', ceremony: '', samsung: false, nationalNote: null,
    final: null, godSeason: false, needRoute: false, routeFallback: null, routeOutcome: null, fa: false, faOffers: null,
    posting: false, trade: false, tradeOffers: null, retirePrompt: false, transition: null, transitionOutcome: null,
    ack: true, feed: null, stub: true
  };
  return state.result;
}
function adminJsonApply() {
  const ta = $('opJson'); if (!ta) return;
  let obj;
  try { obj = JSON.parse(ta.value); } catch (e) { toast('JSON 형식이 올바르지 않아요 — 적용하지 않았어요.'); return; }
  if (!obj || typeof obj !== 'object') { toast('JSON을 읽을 수 없어요.'); return; }
  const src = obj.state || obj;
  if (!src.p || typeof src.p !== 'object' || !src.p.name || typeof src.p.name !== 'string') { toast('p.name 이 필요해요 — 적용하지 않았어요.'); return; }
  if (!src.p.bat || typeof src.p.bat !== 'object' || !src.p.pit || typeof src.p.pit !== 'object') { toast('p.bat / p.pit 이 필요해요 — 적용하지 않았어요.'); return; }
  try {
    const merged = normalizeLegacyState(JSON.parse(JSON.stringify(src)));
    if (!merged.god || typeof merged.god !== 'object') merged.god = { season: false, always: false, noAging: false, injuryImmune: false, teamStr: {} };
    if (!merged.god.teamStr || typeof merged.god.teamStr !== 'object') merged.god.teamStr = {};
    merged.god.always = !!merged.god.always; merged.god.season = !!merged.god.season;
    if (Array.isArray(obj.focus) && obj.focus.length) merged.focus = obj.focus.slice(0, 2);
    if (!Array.isArray(merged.focus) || !merged.focus.length) merged.focus = ['contact', 'power'];
    merged.admin = true;
    merged.version = 3;
    state = merged;
    navKey = 'admin';
    save(); renderGame();
    toast('JSON을 검증하고 적용했어요.');
  } catch (e) { toast('JSON 적용 실패: ' + (e && e.message ? e.message : '오류')); }
}
function renderAdminPanel() {
  const el = $('tab-admin'); if (!el) return;
  if (!state || !state.admin) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  el.classList.remove('hidden');
  const p = state.p, g = state.god;
  const statRow = k => {
    const v = getStat(p, k);
    const on = p.position === 'two' ? true : p.position === 'batter' ? BAT_KEYS.includes(k) : PIT_KEYS.includes(k);
    const dis = on ? '' : 'disabled';
    return `<div class="adrow"><span>${SKILL[k]}</span><b>${v}<span class="adbtns"><button type="button" data-op="statAdj" data-k="${k}" data-d="-5" ${dis}>-5</button><button type="button" data-op="statAdj" data-k="${k}" data-d="5" ${dis}>+5</button><button type="button" data-op="statAdj" data-k="${k}" data-d="99" ${dis}>99</button></span></b></div>
      <div class="adinput-row"><label for="opStat_${k}">직접 입력</label><div class="opsrow" style="margin:0;grid-template-columns:1fr auto"><input id="opStat_${k}" class="adinput" type="number" inputmode="numeric" min="25" max="99" value="${v}" ${dis}><button type="button" data-op="statSet" data-k="${k}" ${dis}>적용</button></div></div>`;
  };
  const teams = adTeams();
  const teamRows = teams.map((t, i) => {
    const cur = teamStrength(t.lg, t.n);
    const edited = g.teamStr && typeof g.teamStr[t.n] === 'number';
    return `<div class="adrow ${t.n === p.team ? 'cur' : ''}"><span>${t.lg} · ${esc(t.n)}${t.n === p.team ? ' <small>현재 팀</small>' : ''}${edited ? ' <small>(수정됨)</small>' : ''}</span><b>${cur.toFixed(3)}<span class="adbtns"><input id="ts_${i}" type="number" step="0.005" min="0.2" max="0.9" value="${cur.toFixed(3)}" style="width:62px;padding:3px 4px;font-size:11px;border-radius:8px;background:var(--card);border:1px solid var(--edge);color:var(--text)"><button type="button" data-op="teamStrSet" data-idx="${i}">저장</button></span></b></div>`;
  }).join('');
  const optsTeam = teams.map(t => `<option ${t.n === p.team ? 'selected' : ''}>${esc(t.n)}</option>`).join('');
  const traitOpts = Object.keys(GROWTH_TRAITS).map(k => `<option value="${k}" ${p.trait.growth === k ? 'selected' : ''}>${GROWTH_TRAITS[k].name}</option>`).join('');
  const posOpts = [['batter', '야수'], ['pitcher', '투수'], ['two', '투타겸업']].map(([v, l]) => `<option value="${v}" ${p.position === v ? 'selected' : ''}>${l}</option>`).join('');
  const roleOpts = rolesFor(p.position).map(r => `<option ${p.role === r ? 'selected' : ''}>${esc(r)}</option>`).join('');
  const si = estimateShare(p);
  const cfg = seasonCfg(p);
  const internals = [
    ['OVR (계산값)', `${p.overall} · ${ovrFormula(p)}`],
    ['잠재력 (능력치 상한)', p.potential],
    ['최고 오버롤', p.peakOvr],
    ['성장 유형', GROWTH_TRAITS[p.trait.growth].name],
    ['나이 / 시즌', `${p.age}세 · ${p.year}`],
    ['단계 / 리그', `${phaseName(p)} · ${p.league}`],
    ['팀', `${p.team} (전력 ${teamStrength(p.league, p.team).toFixed(3)})`],
    ['출전 비중 (실제 추정)', `${Math.round(si * 100)}% · ${roleLabel(si)}`],
    ['승격·콜업 기준선', promoThreshold(p)],
    ['FA 시장가치 (추정)', moneyText(p, marketSalary(p))],
    ['FA 자격', (p.contract === 0 && p.age < 40 && p.age >= 25) ? '취득' : '미취득'],
    ['계약(잔여 연수)', `${p.contract}년`],
    ['연봉', p.salary ? moneyText(p, p.salary) : '—'],
    ['컨디션 / 피로', `${Math.round(p.condition)} / ${Math.round(p.fatigue)}`],
    ['사기 / 신뢰 / 인기', `${Math.round(p.morale)} / ${p.coachTrust} / ${p.fame}`],
    ['병역 면제', p.militaryExempt ? '면제' : '미필'],
    ['상시 신계 모드', g.always ? 'ON' : 'OFF'],
    ['이번 시즌 신계', g.season ? 'ON' : 'OFF'],
    ['노화 면역', g.noAging ? 'ON' : 'OFF'],
    ['부상 면역', g.injuryImmune ? 'ON' : 'OFF'],
    ['레거시 점수 / 등급', `${legacyScore(p)}점 · ${endingTier(p).name}`],
    ['프로 시즌 / 경기', `${p.totals.seasons} / ${p.totals.games}`],
    ['통산 홈런 / 탈삼진', `${p.totals.hr} / ${p.totals.so}`],
    ['MVP / 사이영·최동원 / GG', `${p.totals.mvp} / ${p.totals.cy} / ${p.totals.gg}`],
    ['올스타 / 우승 / 만장일치 MVP', `${p.totals.allstar} / ${p.totals.titles} / ${p.totals.ballon}`],
    ['신장 / 체중 / 등번호', `${p.height || '-'}cm · ${p.weight || '-'}kg · #${p.number != null ? p.number : '-'}`],
    ['다음 진로 · 전환점 상태', hasAnyDecision() ? `${currentDecisionKind()} 대기 중` : '없음 (다음 시즌 진행 가능)'],
    ['시즌 진행 상태', state.pending && state.pending.kind === 'auto' ? `자동 진행 중 ${state.pending.cur}/${state.pending.total}` : (state.pending && state.pending.kind === 'summary' ? '시즌 결산 표시 중' : '대기')]
  ].map(([k, v]) => `<div class="adrow"><span>${esc(k)}</span><b>${esc(String(v))}</b></div>`).join('');
  const jsonTxt = JSON.stringify({ p, focus: state.focus, god: state.god, result: state.result }, null, 1);
  el.innerHTML = `
  <div class="panel">
    <div class="ad-group-title"><span>⚡ 관리자 OP 패널</span><button type="button" class="dark tiny" data-action="adminLock">잠그기</button></div>
    <p class="ad-note">모든 걸 보고, 내 마음대로 바꾸는 God-View. 변경은 즉시 저장됩니다.</p>
    <div class="oppicks">
      <button type="button" class="${g.always ? 'on' : ''}" data-op="godAlways">상시 신계 모드 ${g.always ? 'ON' : 'OFF'}</button>
      <button type="button" class="${g.season ? 'on' : ''}" data-op="godseason">이번 시즌 신계 ${g.season ? 'ON' : 'OFF'}</button>
      <button type="button" class="${g.noAging ? 'on' : ''}" data-op="naging">노화 면역 ${g.noAging ? 'ON' : 'OFF'}</button>
      <button type="button" class="${g.injuryImmune ? 'on' : ''}" data-op="immune">부상 면역 ${g.injuryImmune ? 'ON' : 'OFF'}</button>
      <button type="button" class="${p.militaryExempt ? 'on' : ''}" data-op="military">병역 면제 ${p.militaryExempt ? 'ON' : 'OFF'}</button>
      <button type="button" data-op="maxcond">컨디션·사기·신뢰 100</button>
      <button type="button" data-op="stat99">올스탯 99</button>
      <button type="button" data-op="pot99">잠재력 99</button>
      <button type="button" data-op="simSeason">즉시 다음 시즌 시뮬 ⏩</button>
      <button type="button" data-op="rejuvenate">회춘 (-5살)</button>
    </div>
  </div>

  <div class="panel">
    <div class="ad-group-title"><span>능력치 직접 조작 (12종)</span><span class="ad-tag">-5 / +5 / 99 / 숫자 입력</span></div>
    <div class="adtable">${BAT_KEYS.map(statRow).join('')}</div>
    <div class="adtable" style="margin-top:10px">${PIT_KEYS.map(statRow).join('')}</div>
  </div>

  <div class="panel">
    <div class="ad-group-title"><span>프로필 · 성장 · 계약</span></div>
    <div class="adrow"><span>나이</span><b>${p.age}세<span class="adbtns"><button type="button" data-op="ageShift" data-d="-5">-5</button><button type="button" data-op="ageShift" data-d="-1">-1</button><button type="button" data-op="ageShift" data-d="1">+1</button><button type="button" data-op="ageShift" data-d="5">+5</button></span></b></div>
    <div class="adinput-row"><label for="opYear">연도</label><div class="opsrow" style="margin:0"><input id="opYear" class="adinput" type="number" inputmode="numeric" value="${p.year}"><button type="button" data-op="yearSet">적용</button></div></div>
    <div class="opsrow"><select id="opTrait" aria-label="성장 유형">${traitOpts}</select><button type="button" data-op="traitSet">성장 유형 적용</button></div>
    <div class="opsrow"><select id="opPos" aria-label="포지션">${posOpts}</select><select id="opRole" aria-label="역할">${roleOpts}</select></div>
    <button type="button" class="wide" data-op="posSet" style="padding:10px">포지션 · 역할 적용</button>
    <div class="adinput-row"><label for="opPot">잠재력</label><div class="opsrow" style="margin:0"><input id="opPot" class="adinput" type="number" inputmode="numeric" min="25" max="99" value="${p.potential}"><button type="button" data-op="potSet">적용</button></div></div>
    <div class="adrow"><span>계약 잔여</span><b>${p.contract || 0}년<span class="adbtns"><button type="button" data-op="contractShift" data-d="-1">-1</button><button type="button" data-op="contractShift" data-d="1">+1</button></span></b></div>
    <div class="adinput-row"><label for="opContract">계약 연수</label><div class="opsrow" style="margin:0"><input id="opContract" class="adinput" type="number" inputmode="numeric" min="0" max="20" value="${p.contract || 0}"><button type="button" data-op="contractSet">적용</button></div></div>
    <div class="adinput-row"><label for="opSalary">연봉(만원)</label><div class="opsrow" style="margin:0"><input id="opSalary" class="adinput" type="number" inputmode="numeric" value="${p.salary || 0}"><button type="button" data-op="salarySet">적용</button></div></div>
    <button type="button" class="dark wide" data-op="salaryMax" style="padding:10px">연봉 1,000억 원 원클릭 💰</button>
  </div>

  <div class="panel">
    <div class="ad-group-title"><span>KBO · MLB 20팀 이적 · 팀 전력 수정</span></div>
    <div class="opsrow"><select id="opTeam" aria-label="이적할 팀">${optsTeam}</select><button type="button" data-op="transfer">이적</button></div>
    <div class="adtable small">${teamRows}</div>
    <button type="button" class="dark wide" data-op="teamStrReset" style="padding:10px">모든 팀 전력 초기화</button>
  </div>

  <div class="panel">
    <div class="ad-group-title"><span>강제 이벤트 · 커리어 즉시 발동</span></div>
    <div class="oppicks">
      <button type="button" data-op="callup">1군 / MLB 콜업</button>
      <button type="button" data-op="openFA">FA 시장 즉시 열기</button>
      <button type="button" data-op="openPosting">MLB 포스팅 즉시 제안</button>
      <button type="button" data-op="openTrade">트레이드 즉시 제안</button>
      <button type="button" data-op="national">국가대표 · WBC 금메달</button>
    </div>
    <div class="oppicks" style="margin-top:8px">
      <button type="button" data-op="tMvp">MVP +1</button>
      <button type="button" data-op="tCy">사이영·최동원 +1</button>
      <button type="button" data-op="tGg">GG·실버슬러거 +1</button>
      <button type="button" data-op="tTitle">우승 +1</button>
      <button type="button" data-op="tBallon">만장일치 MVP +1</button>
    </div>
    <div class="oppicks" style="margin-top:8px">
      <button type="button" class="warn" data-op="resetTrophies">트로피 초기화</button>
      <button type="button" class="warn" data-op="resetStats">스탯 초기화 (전부 45)</button>
    </div>
    <p class="ad-note">초기화·은퇴·JSON 적용은 모두 하단 시트의 취소/확인을 거칩니다.</p>
  </div>

  <div class="panel">
    <div class="ad-group-title"><span>모든 내부 수치 · 확률 투명 공개</span></div>
    <div class="adtable">${internals}</div>
  </div>

  <div class="panel">
    <div class="ad-group-title"><span>세이브 JSON 보기 · 복사 · 편집 적용</span></div>
    <details class="adjson" open>
      <summary>현재 세이브 JSON (p · focus · god · result)</summary>
      <textarea id="opJson" spellcheck="false">${esc(jsonTxt)}</textarea>
      <div class="opsrow"><button type="button" class="dark" data-op="jsonCopy">복사</button><button type="button" data-op="jsonApply">JSON 검증 후 적용</button></div>
      <p class="ad-note">잘못된 JSON·필수 필드(p.name, p.bat, p.pit) 누락은 자동으로 거부돼요.</p>
    </details>
  </div>`;
}
function handleOp(op, ds) {
  if (!state || !state.admin) return;
  const p = state.p;
  if (!state.god) state.god = { season: false, always: false, noAging: false, injuryImmune: false, teamStr: {} };
  if (!state.god.teamStr || typeof state.god.teamStr !== 'object') state.god.teamStr = {};
  const keys = relevantKeys(p);
  const after = () => { p.overall = calcOvr(p); p.peakOvr = Math.max(p.peakOvr, p.overall); save(); renderGame(); };
  if (op === 'godAlways') { state.god.always = !state.god.always; toast('상시 신계 모드 ' + (state.god.always ? 'ON — 끌 때까지 매 시즌 신계!' : 'OFF')); }
  else if (op === 'godseason') { state.god.season = !state.god.season; toast('이번 시즌 신계 ' + (state.god.season ? '확정! 다음 시즌이 전설이 됩니다' : '해제')); }
  else if (op === 'naging') { state.god.noAging = !state.god.noAging; toast('노화 면역 ' + (state.god.noAging ? 'ON' : 'OFF')); }
  else if (op === 'immune') { state.god.injuryImmune = !state.god.injuryImmune; if (state.god.injuryImmune) { p.fatigue = 0; p.condition = 100; p.injuryNote = ''; } toast('부상 면역 ' + (state.god.injuryImmune ? 'ON' : 'OFF')); }
  else if (op === 'military') { p.militaryExempt = !p.militaryExempt; toast('병역 ' + (p.militaryExempt ? '면제 ✔' : '미필')); }
  else if (op === 'stat99') { p.potential = 99; keys.forEach(k => addStat(p, k, 99)); toast('올스탯 99! OVR ' + calcOvr(p) + ' ⚡'); }
  else if (op === 'pot99') { p.potential = 99; toast('잠재력 99'); }
  else if (op === 'maxcond') { p.condition = 100; p.fatigue = 0; p.morale = 100; p.coachTrust = 99; p.fame = 100; toast('컨디션·피로·사기·신뢰·인기 100'); }
  else if (op === 'stat10' || op === 'stat20') { const n = op === 'stat10' ? 10 : 20; p.potential = Math.max(p.potential, 99); keys.forEach(k => addStat(p, k, n)); toast(`전 능력치 +${n}!`); }
  else if (op === 'statAdj') {
    const k = ds && ds.k, d = Number(ds && ds.d) || 0;
    if (k) { if (d >= 99) p.potential = 99; else if (d > 0) p.potential = Math.max(p.potential, 99); addStat(p, k, d); toast(`${SKILL[k]} → ${getStat(p, k)}`); }
  }
  else if (op === 'statSet') {
    const k = ds && ds.k; const inp = $('opStat_' + k); const v = clamp(Math.round(Number(inp && inp.value)), 25, 99);
    if (k && Number.isFinite(v)) {
      const isBat = BAT_KEYS.includes(k);
      (isBat ? p.bat : p.pit)[k] = v;
      if (v > p.potential) p.potential = Math.min(99, v);
      toast(`${SKILL[k]} → ${v}`);
    } else toast('25~99 사이 숫자를 입력해 주세요.');
  }
  else if (op === 'ageShift') { const d = Number(ds && ds.d) || 0; p.age = clamp(p.age + d, 14, 60); toast(`나이 → ${p.age}세`); }
  else if (op === 'yearShift') { const d = Number(ds && ds.d) || 0; p.year = clamp(p.year + d, 2000, 2100); toast(`시즌 → ${p.year}`); }
  else if (op === 'yearSet') { const inp = $('opYear'); const y = clamp(Math.round(Number(inp && inp.value)), 2000, 2100); if (Number.isFinite(y)) { p.year = y; toast(`시즌 → ${p.year}`); } }
  else if (op === 'traitSet') { const sel = $('opTrait'); if (sel && GROWTH_TRAITS[sel.value]) { p.trait = { growth: sel.value }; toast('성장 유형 → ' + GROWTH_TRAITS[sel.value].name); } }
  else if (op === 'posSet') {
    const ps = $('opPos'), rs = $('opRole');
    const pos = ps && ['batter', 'pitcher', 'two'].indexOf(ps.value) >= 0 ? ps.value : p.position;
    p.position = pos;
    const valid = rolesFor(pos);
    p.role = (rs && valid.indexOf(rs.value) >= 0) ? rs.value : valid[0];
    toast(`포지션 → ${pos === 'pitcher' ? '투수' : pos === 'two' ? '투타겸업' : '야수'} · ${p.role}`);
  }
  else if (op === 'potSet') { const inp = $('opPot'); const v = clamp(Math.round(Number(inp && inp.value)), 25, 99); if (Number.isFinite(v)) { p.potential = v; toast(`잠재력 → ${v}`); } }
  else if (op === 'contractShift') { const d = Number(ds && ds.d) || 0; p.contract = clamp((p.contract || 0) + d, 0, 20); toast(`계약 잔여 → ${p.contract}년`); }
  else if (op === 'contractSet') { const inp = $('opContract'); const v = clamp(Math.round(Number(inp && inp.value)), 0, 20); if (Number.isFinite(v)) { p.contract = v; toast(`계약 잔여 → ${v}년`); } }
  else if (op === 'salarySet') { const inp = $('opSalary'); const v = Math.max(0, Math.round(Number(inp && inp.value))); if (Number.isFinite(v)) { p.salary = v; p.maxSalary = Math.max(p.maxSalary || 0, v); toast(`연봉 → ${moneyText(p, v)}`); } }
  else if (op === 'salaryMax') { p.salary = 10000000; p.maxSalary = Math.max(p.maxSalary || 0, p.salary); p.contract = Math.max(p.contract, 5); toast('연봉 1,000억 원 💰'); }
  else if (op === 'rejuvenate') { p.age = Math.max(14, p.age - 5); toast('회춘! 5살이 젊어졌습니다'); }
  else if (op === 'transfer') {
    const sel = $('opTeam'); const team = sel ? sel.value : null;
    if (team) {
      const kbo = KBO_TEAMS.some(t => t[0] === team);
      p.team = team; p.league = kbo ? 'KBO' : 'MLB';
      if (p.phase !== 'retired') { p.phase = 'pro'; p.levelName = kbo ? '1군' : '메이저리그'; if (!p.rookieFlag && p.totals.seasons === 0) p.rookieFlag = true; }
      p.contract = Math.max(p.contract, 5); p.yearsAtTeam = 0;
      if (p.salary < 1000) p.salary = kbo ? 30000 : 280000;
      toast(`${team}(으)로 이적 완료!`);
    }
  }
  else if (op === 'teamStrSet') {
    const idx = Number(ds && ds.idx); const t = adTeams()[idx]; const inp = $('ts_' + idx); const v = Number(inp && inp.value);
    if (t && Number.isFinite(v) && v >= 0.2 && v <= 0.9) { state.god.teamStr[t.n] = Math.round(v * 1000) / 1000; toast(`${t.n} 전력 → ${v.toFixed(3)}`); }
    else toast('팀 전력은 0.200 ~ 0.900 사이로 입력해 주세요.');
  }
  else if (op === 'teamStrReset') { state.god.teamStr = {}; toast('모든 팀 전력을 초기화했어요.'); }
  else if (op === 'callup') {
    if (p.phase !== 'retired') {
      p.phase = 'pro'; if (p.league !== 'MLB') p.league = 'KBO';
      p.team = KBO_TEAMS.some(t => t[0] === p.team) || MLB_TEAMS.some(t => t[0] === p.team) ? p.team : KBO_TEAMS[0][0];
      p.level = 3; p.levelName = p.league === 'MLB' ? '메이저리그' : '1군'; p.rookieFlag = true; p.contract = Math.max(p.contract, 3);
      if (!p.salary) p.salary = p.league === 'MLB' ? 60000 : 5000;
      toast('콜업! ' + p.levelName);
    }
  }
  else if (op === 'openFA') { const r = ensureAdminResult(); if (!r.fa) { r.fa = true; r.faOffers = makeFAOffers(p); } toast('FA 시장이 열렸어요 — 확인할 일에서 선택하세요'); }
  else if (op === 'openPosting') { const r = ensureAdminResult(); r.posting = true; toast('MLB 포스팅 제안이 도착했어요'); }
  else if (op === 'openTrade') { const r = ensureAdminResult(); if (!r.trade) { r.trade = true; r.tradeOffers = makeTradeOffers(p); } toast('트레이드 제안이 도착했어요'); }
  else if (op === 'national') { p.trophies.push(`${p.year} 국가대표 · WBC 우승`); p.totals.natTitles = (p.totals.natTitles || 0) + 1; p.militaryExempt = true; story(`${p.year}년 국가대표로 태극마크를 달고 금메달을 목에 걸었다! (병역 면제)`); toast('국가대표 발탁 + 금메달! 병역 면제'); }
  else if (op === 'tMvp') { p.totals.mvp++; p.totals.awards++; p.trophies.push(`${p.year} 리그 MVP`); toast('MVP +1 👑'); }
  else if (op === 'tCy') { p.totals.cy++; p.totals.awards++; p.trophies.push(`${p.year} ${p.league === 'MLB' ? '사이영상' : '최동원상'}`); toast('사이영·최동원 +1 🏆'); }
  else if (op === 'tGg') { p.totals.gg++; p.totals.awards++; p.trophies.push(`${p.year} ${p.league === 'MLB' ? '실버슬러거' : '골든글러브'}`); toast('골든글러브 +1 🧤'); }
  else if (op === 'tTitle') { p.totals.titles++; p.trophies.push(`${p.year} 우승`); toast('우승 +1 🏆'); }
  else if (op === 'tBallon') { p.totals.ballon++; p.totals.awards++; p.trophies.push(`${p.year} 만장일치 MVP`); story(`${p.year}년, 만장일치 MVP를 수상했다!`); toast('만장일치 MVP +1 👑'); }
  else if (op === 'simSeason') {
    if (hasBlockingDecision() || p.phase === 'route') { toast('남아 있는 결정을 먼저 마쳐 주세요.'); decisionOpen = true; renderFlow(); return; }
    startSeason({ instant: true }); return;
  }
  else if (op === 'resetTrophies') {
    confirmSheet('트로피 초기화', '트로피·수상 기록(우승, MVP, 만장일치 MVP, 올스타 등)을 모두 지웁니다. 되돌릴 수 없어요.', {
      cancelText: '취소', okText: '초기화', okKind: 'danger',
      onOk: () => {
        p.trophies = [];
        ['awards', 'mvp', 'cy', 'gg', 'allstar', 'titles', 'roy', 'ballon', 'natTitles', 'wsMvp'].forEach(k => { p.totals[k] = 0; });
        p.hist.forEach(h => { if (h) { h.awards = []; h.champ = false; } });
        save(); renderGame(); toast('트로피를 초기화했어요.');
      }
    });
    return;
  }
  else if (op === 'resetStats') {
    confirmSheet('스탯 초기화', '모든 능력치를 45, 잠재력을 80으로 되돌립니다. (나이·시즌·커리어 기록은 유지)', {
      cancelText: '취소', okText: '초기화', okKind: 'danger',
      onOk: () => {
        BAT_KEYS.forEach(k => { p.bat[k] = 45; });
        PIT_KEYS.forEach(k => { p.pit[k] = 45; });
        p.potential = 80; p.lastDiffs = {}; p.overall = calcOvr(p); p.peakOvr = p.overall;
        save(); renderGame(); toast('스탯을 초기화했어요.');
      }
    });
    return;
  }
  else if (op === 'jsonCopy') {
    const ta = $('opJson');
    if (ta) {
      try {
        ta.focus(); ta.select();
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).catch(() => {});
        document.execCommand('copy');
      } catch (e) {}
      toast('JSON 복사 시도 완료 — 길게 눌러 복사하세요');
    }
    return;
  }
  else if (op === 'jsonApply') { adminJsonApply(); return; }
  after();
}

/* ================= legacy & ending ================= */
const KBO_SAL = [[58, 3000], [65, 4500], [72, 9000], [78, 20000], [84, 50000], [88, 90000], [92, 160000], [96, 260000]];
const MLB_SAL = [[65, 100000], [72, 280000], [78, 700000], [84, 1680000], [88, 3080000], [92, 4480000], [96, 5880000]];
function marketSalary(p) {
  const tbl = p.league === 'MLB' ? MLB_SAL : KBO_SAL;
  return Math.round(interp(tbl, p.overall) / 100) * 100;
}
function legacyScore(p) {
  const t = p.totals;
  let s = 0;
  s += t.ballon * 70 + t.mvp * 28 + t.cy * 22 + t.gg * 8 + t.allstar * 4 + t.titles * 16 + t.roy * 8 + t.natTitles * 12;
  s += Math.min(70, t.hr * 0.4) + Math.min(30, t.h * 0.03) + Math.min(30, t.w * 1.5) + Math.min(25, t.so * 0.05) + Math.min(20, t.sv * 0.4);
  s += Math.max(0, p.peakOvr - 55) * 1.1;
  s += Math.min(20, t.seasons * 0.8);
  return Math.round(s);
}
function endingTier(p) {
  const s = legacyScore(p), t = p.totals || {};
  const titles = t.titles || 0;
  if (t.ballon >= 1 || s >= 230) return { name: '명예의 전당', en: 'HALL OF FAME', desc: '만장일치 MVP에 빛나는 전설. 벤치 끝자리에서 시작한 소년이 마침내 야구의 전당에 이름을 새겼다.' };
  if (s >= 140) return { name: 'MLB 올스타', en: 'MLB ALL-STAR', desc: '세계 최고 무대에서 통하는 선수. 올스타 무대가 어울리는 이름이다.' };
  if (s >= 80) return { name: '리그 지배자', en: 'LEAGUE DOMINATOR', desc: '리그를 대표하는 정상급 선수. MVP 트로피가 커리어를 증명한다.' };
  if (s >= 40) return { name: 'KBO 주전', en: 'KBO STARTER', desc: titles > 0 ? '1군 무대에서 우승까지 경험한 주전 선수. 팬들이 이름을 외친다.' : '1군 무대를 꾸준히 지킨 주전 선수. 팬들이 이름을 외친다.' };
  if (s >= 18) return { name: '2군 스타', en: 'FUTURES STAR', desc: titles > 0 ? '1군 우승의 기쁨을 맛봤지만, 아직 주전 자리를 굳히지 못했다.' : '퓨처스리그에서 이름을 날렸지만 1군 벽을 넘지 못했다.' };
  if (titles > 0) return { name: '벤치 워머', en: 'BENCH WARMER', desc: '1군 우승의 순간을 함께했지만, 그라운드에서 빛난 시간은 짧았다.' };
  return { name: '벤치 워머', en: 'BENCH WARMER', desc: '기회를 기다렸지만 크게 빛나지 못한 선수. 그래도 야구는 인생의 일부로 남았다.' };
}
function endingProgress(p) {
  const s = legacyScore(p);
  const tiers = [[18, '2군 스타'], [40, 'KBO 주전'], [80, '리그 지배자'], [140, 'MLB 올스타'], [230, '명예의 전당']];
  for (const [n, name] of tiers) if (s < n) return { next: name, need: n - s };
  return { next: null, need: null };
}
function careerNickname(p) {
  const t = p.totals || {};
  const peak = p.peakOvr || 0;
  const seasons = t.seasons || 0;
  const avg = t.ab >= 50 ? t.h / t.ab : null;
  const era = t.ip >= 20 ? (t.er * 9 / t.ip) : null;
  const isTwo = p.position === 'two', isPit = p.position === 'pitcher';
  if (t.ballon >= 2) return '명예의 전당급 전설';
  if (t.mvp >= 3) return '리그의 왕';
  if (t.titles >= 3) return '우승 청부사';
  if (isTwo) {
    if (peak >= 88 || ((t.hr || 0) >= 150 && (t.so || 0) >= 400)) return '마운드와 타석의 지배자';
    if (peak >= 78 && seasons >= 3) return '이도류 스타';
    if (seasons >= 4) return '꾸준한 이도류';
    return '도전하는 이도류';
  }
  if (isPit) {
    if (era !== null && era <= 2.80 && peak >= 86) return '마운드의 지배자';
    if (t.cy > 0) return '에이스의 품격';
    if (era !== null && era <= 3.50 && peak >= 78) return '마운드의 핵심';
    if ((t.so || 0) >= 800) return '탈삼진 머신';
    if (seasons >= 10) return '꾸준한 등판러';
    return '마운드의 도전자';
  }
  if ((t.hr || 0) >= 300) return '홈런 제조기';
  if (avg !== null && avg >= 0.320 && seasons >= 5) return '안타의 장인';
  if ((t.h || 0) >= 1500) return '안타의 장인';
  if (peak >= 90) return '완성형 슈퍼스타';
  if (peak >= 80) return '리그를 위협하는 타자';
  if (seasons >= 10) return '꾸준함의 전설';
  if (seasons === 0) return '꿈을 좇은 소년';
  return '그라운드의 도전자';
}
function buildShareText(p) {
  const t = p.totals, tr = endingTier(p);
  const lines = [];
  lines.push(`⚾ 벤치에서 메이저리그까지 — ${p.name}의 야구 인생`);
  lines.push(`최종 등급: ${tr.name} (레거시 ${legacyScore(p)}점)`);
  lines.push(`최고 오버롤 ${p.peakOvr} · 프로 ${t.seasons}시즌 · ${t.games}경기`);
  if (t.ab > 0) lines.push(`타자: 타율 ${f3(t.h / t.ab)} · ${t.h}안타 · ${t.hr}홈런 · ${t.rbi}타점 · ${t.sb}도루`);
  if (t.ip > 0) lines.push(`투수: ${t.w}승 ${t.l}패 · ERA ${(t.er * 9 / t.ip).toFixed(2)} · ${t.so}탈삼진 · ${t.sv}세이브`);
  lines.push(`수상: MVP ${t.mvp} · 사이영/최동원 ${t.cy} · 골든글러브/실버슬러거 ${t.gg} · 올스타 ${t.allstar} · 우승 ${t.titles} · 만장일치 MVP ${t.ballon}`);
  return lines.join('\n');
}
function renderEnding() {
  if (!state) return;
  const p = state.p, t = p.totals, tr = endingTier(p), sc = legacyScore(p);
  const avg = t.ab ? f3(t.h / t.ab) : '—';
  const era = t.ip ? (t.er * 9 / t.ip).toFixed(2) : '—';
  const batted = t.ab > 0, pitched = t.ip > 0;
  const awardsAll = Array.from(new Set(p.trophies || [])).filter(a => typeof a === 'string' && !isBogusMsg(a));
  const clubs = {}; p.hist.forEach(x => { if (x && x.team) clubs[x.team] = (clubs[x.team] || 0) + 1; });
  const clubLine = Object.entries(clubs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([n, k]) => `${n} ${k}시즌`).join(' · ');
  const av = avatarHTML(p);
  const maxSal = p.maxSalary || p.salary || 0;
  const salTxt = maxSal ? moneyText(p, maxSal) : '—';
  const typeLbl = p.position === 'two' ? '투타겸업' : p.position === 'pitcher' ? '투수' : '야수';
  const roleTxt = (p.role && p.role !== (p.position === 'two' ? '투타겸업' : '')) ? ' · ' + p.role : '';
  const cell = (v, l) => `<div class="ecell"><b>${esc(String(v))}</b><small>${esc(l)}</small></div>`;
  let grids = `<div class="egrid">${[['최고 OVR', p.peakOvr], ['프로 시즌', t.seasons], ['출장 경기', t.games], ['레거시 점수', sc], ['우승', (t.titles || 0) + '회'], ['등번호', p.number != null ? '#' + p.number : '—']].map(([l, v]) => cell(v, l)).join('')}</div>`;
  if (batted) grids += `<div class="egrid">${[['통산 타율', avg], ['홈런', t.hr], ['타점', t.rbi]].map(([l, v]) => cell(v, l)).join('')}</div>`;
  if (pitched) grids += `<div class="egrid">${[['승', t.w], ['ERA', era], ['탈삼진', t.so]].map(([l, v]) => cell(v, l)).join('')}</div>`;
  const kvRows = [];
  kvRows.push(['최고 연봉', salTxt]);
  kvRows.push(['MVP', t.mvp]);
  kvRows.push(['만장일치 MVP', t.ballon]);
  kvRows.push(['국가대표 우승', (t.natTitles || 0) + '회']);
  if (batted) kvRows.push(['도루', t.sb]);
  if (pitched) kvRows.push(['세이브', t.sv]);
  $('endingRoot').innerHTML = `<div class="endingwrap">
    <div class="endingtop"><span>벤치에서 메이저리그까지</span><span>${p.year}</span></div>
    <div class="endingcard">
      <div class="eavatar">${av}</div>
      <div class="ebadge-wrap"><span class="endingbadge">${esc(tr.en)}</span></div>
      <div class="ename-main">${esc(tr.name)}</div>
      <p class="emeta">${esc(p.name)} · ${esc(p.nation)} · ${esc(p.hand || '')} · ${typeLbl}${roleTxt}</p>
      <p class="ename">별명 · “${esc(careerNickname(p))}”</p>
      <p class="edesc">${esc(tr.desc)}</p>
      ${grids}
      <div class="ekv">${kvRows.map(([k, v]) => `<div class="kv"><span>${esc(k)}</span><b>${esc(String(v))}</b></div>`).join('')}</div>
      ${clubLine ? `<div class="eclubs"><b>🏟️ 뛰었던 구단</b><span>${esc(clubLine)}</span></div>` : ''}
      <div class="awards">${awardsAll.length ? awardsAll.map(a => `<span class="award ${/만장일치|명예의 전당|월드시리즈|한국시리즈|WBC/.test(a) ? 'mega' : ''}">${esc(a)}</span>`).join('') : '<span class="muted">트로피 없음</span>'}</div>
      <h3>인생 이야기</h3>
      <div class="storyline">${p.story.map(s => `<div class="sy">${s.year} · ${s.age}세</div><p>${esc(s.text)}</p>`).join('')}</div>
      <div class="actions">
        <button type="button" class="green" data-action="copyResult">📋 결과 복사</button>
        <button type="button" class="dark" data-action="newFromEnding">새 야구 인생 시작</button>
      </div>
      <button type="button" class="dark wide" data-action="home">홈으로</button>
      <textarea id="shareBox" class="hidden" readonly></textarea>
    </div>
    <p class="endingfootnote">BENCH TO THE MAJORS · BASEBALL CAREER · v5.1</p>
  </div>`;
}

/* ================= legacy save migration (v1 → v5) ================= */
const DEFAULT_TOTALS = { seasons: 0, games: 0, ab: 0, h: 0, hr: 0, rbi: 0, r: 0, sb: 0, bb: 0, ip: 0, er: 0, w: 0, l: 0, so: 0, sv: 0, awards: 0, mvp: 0, cy: 0, gg: 0, allstar: 0, titles: 0, roy: 0, ballon: 0, natTitles: 0 };
const BOGUS_MSG_RE = [/0홈런 폭발/, /(^|[^\d])0승\s*[!！]/, /(^|[^\d])0승\s*돌파/, /\bNaN\b/, /\bundefined\b/, /\{(name|team|hr|avg|era|w)\}/];
function cleanLegacyText(s) { return typeof s === 'string' ? s.replace(/🏏/g, '⚾') : s; }
function isBogusMsg(s) { return typeof s === 'string' && BOGUS_MSG_RE.some(re => re.test(s)); }
function scrubLegacyStrings(obj, seen) {
  if (obj == null || typeof obj !== 'object' || seen.has(obj)) return;
  seen.add(obj);
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (typeof v === 'string') obj[k] = cleanLegacyText(v);
    else if (v && typeof v === 'object') scrubLegacyStrings(v, seen);
  }
}
function normalizeLegacyState(st) {
  if (!st || !st.p) return st;
  const p = st.p;
  // v1 stored an emoji string in p.avatar (no avatarIdx); v2+ stores 0–11 in p.avatarIdx
  const avSrc = p.avatarIdx != null ? p.avatarIdx : (p.avatar != null ? p.avatar : p.name);
  p.avatarIdx = resolveAvatarIdx(avSrc);
  delete p.avatar;
  if (p.photo != null && !validPhoto(p.photo)) p.photo = null;
  if (p.photo === undefined) p.photo = null;
  if (typeof p.school !== 'string') p.school = (p.phase === 'school' ? p.team : HS_TEAM) || HS_TEAM;
  if (st.lastMomentIds !== undefined && !Array.isArray(st.lastMomentIds)) st.lastMomentIds = [];
  if (st.draftOffer === undefined) st.draftOffer = null;
  if (!p.totals || typeof p.totals !== 'object') p.totals = {};
  Object.keys(DEFAULT_TOTALS).forEach(k => { if (!Number.isFinite(Number(p.totals[k]))) p.totals[k] = DEFAULT_TOTALS[k]; });
  if (!Array.isArray(p.hist)) p.hist = [];
  if (!Array.isArray(p.news)) p.news = [];
  if (!Array.isArray(p.story)) p.story = [];
  if (!Array.isArray(p.trophies)) p.trophies = [];
  if (!p.bat || typeof p.bat !== 'object') p.bat = {};
  if (!p.pit || typeof p.pit !== 'object') p.pit = {};
  BAT_KEYS.forEach(k => { if (!Number.isFinite(Number(p.bat[k]))) p.bat[k] = 45; });
  PIT_KEYS.forEach(k => { if (!Number.isFinite(Number(p.pit[k]))) p.pit[k] = 45; });
  if (!p.trait || !GROWTH_TRAITS[p.trait.growth]) p.trait = { growth: 'normal' };
  if (!Number.isFinite(Number(p.peakOvr)) || !Number(p.peakOvr)) p.peakOvr = Number.isFinite(Number(p.overall)) ? Number(p.overall) : 0;
  if (!Number.isFinite(Number(p.overall))) p.overall = calcOvr(p);
  // text repair: cricket bat emoji → baseball; drop bogus legacy ticker/reaction lines
  scrubLegacyStrings(st, new Set());
  p.news = p.news.filter(n => n && typeof n.msg === 'string' && !isBogusMsg(n.msg));
  p.story = p.story.filter(s => s && typeof s.text === 'string' && !isBogusMsg(s.text));
  p.trophies = p.trophies.filter(t => typeof t === 'string' && !isBogusMsg(t));
  p.hist.forEach(h => {
    if (!h) return;
    if (!Array.isArray(h.awards)) h.awards = h.awards ? [String(h.awards)] : [];
    h.awards = h.awards.filter(a => !isBogusMsg(a));
    if (h.summary && isBogusMsg(h.summary)) h.summary = '출전 기록 없음';
    if (h.b && !Number.isFinite(Number(h.b.hr))) h.b.hr = 0;
  });
  if (st.result && typeof st.result === 'object') {
    if (Array.isArray(st.result.awards)) st.result.awards = st.result.awards.filter(a => !isBogusMsg(a));
    if (st.result.summary && isBogusMsg(st.result.summary)) st.result.summary = '';
    if (st.result.final) st.result.final = sanitizeFinal(st.result.final, p.position !== 'pitcher');
    if (st.result.ack == null) st.result.ack = false;
    if (st.result.transition === undefined) st.result.transition = null;
    if (st.result.levelKey == null) st.result.levelKey = levelKey(p);
    if (st.result.levelLabel == null) st.result.levelLabel = phaseName(p);
  }
  if (!st.god || typeof st.god !== 'object') st.god = {};
  st.god.season = !!st.god.season; st.god.noAging = !!st.god.noAging; st.god.injuryImmune = !!st.god.injuryImmune;
  st.god.always = !!st.god.always;
  if (!st.god.teamStr || typeof st.god.teamStr !== 'object') st.god.teamStr = {};
  if (!Array.isArray(st.focus) || !st.focus.length) st.focus = ['contact', 'power'];
  if (!p.lastDiffs || typeof p.lastDiffs !== 'object') p.lastDiffs = {};
  if (!Number.isFinite(Number(p.lastDeltaOvr))) p.lastDeltaOvr = 0;
  // v5 pending migration: v4.2 manual flow ('timeline'/'camp'/'event'/'clutch'/'clutchDone') → ready;
  // 'result' → season summary; 'auto' (left mid-animation) → the season is already computed → summary.
  if (st.pending && typeof st.pending === 'object') {
    const k = st.pending.kind;
    if (k === 'result') st.pending = { kind: 'summary' };
    else if (k === 'auto') {
      // v5.1: 진행 중 저장된 auto 는 finalize 완료(result 존재)일 때만 결산으로, 아니면 시즌 시작 전 상태로
      st.pending = st.result ? { kind: 'summary' } : null;
      if (!st.result) st.ctx = null;
    }
    else if (k === 'summary') st.pending = st.result ? { kind: 'summary' } : null;
    else st.pending = null;
  } else st.pending = null;
  if (!st.pending) st.ctx = null;
  st.version = 3;
  return st;
}
function loadSlot(i) {
  const s = slots[i];
  if (!s || !s.state) { toast('저장된 커리어가 없습니다.'); return; }
  slot = i; state = normalizeLegacyState(s.state);
  if (!state.focus) state.focus = ['contact', 'power'];
  if (!state.god) state.god = { season: false, always: false, noAging: false, injuryImmune: false, teamStr: {} };
  if (!state.god.teamStr) state.god.teamStr = {};
  if (adminDefault) state.admin = true; else if (state.admin == null) state.admin = false;
  if (state.result && state.result.feed == null && !state.result.stub) {
    try { state.result.feed = buildCommunityFeed(state.p, state.result); } catch (e) {}
  }
  decisionOpen = false; navKey = 'home';
  document.body.dataset.screen = 'game';
  renderGame(); showScreen('game');
  save(); // persist migration back to localStorage
  toast(`${state.p.name}의 커리어를 불러왔습니다.`);
}
function exportSave() {
  if (!state) { toast('내보낼 커리어가 없습니다.'); return; }
  const blob = new Blob([JSON.stringify({ slot, save: state }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `bench-to-mlb-${state.p.name}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('커리어 백업 파일을 만들었습니다.');
}
function importSave() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = '.json,application/json';
  input.onchange = () => {
    const f = input.files && input.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(rd.result); const s = data.save || data;
        if (!s.p || !s.p.name) throw new Error('bad');
        slot = clamp(Number(data.slot) || 0, 0, 2); state = normalizeLegacyState(s);
        if (!state.focus) state.focus = ['contact', 'power'];
        if (adminDefault) state.admin = true; else if (state.admin == null) state.admin = false;
        if (!state.god.teamStr) state.god.teamStr = {};
        decisionOpen = false; navKey = 'home';
        document.body.dataset.screen = 'game';
        renderGame(); showScreen('game'); save(); toast('커리어를 불러왔습니다.');
      } catch (e) { toast('올바른 백업 파일이 아닙니다.'); }
    };
    rd.readAsText(f);
  };
  input.click();
}

/* ================= v5.1 contract sheet + DPR signature pad ================= */
let sigPad = null;
function sigInkColor() { return currentTheme() === 'light' ? '#14213d' : '#eaf1ff'; }
function padMid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
function sigDrawSegment(pad, m1, p1, m2, w) {
  const cx = pad.cx; if (!cx) return;
  try {
    if (typeof cx.beginPath === 'function') cx.beginPath();
    if (typeof cx.moveTo === 'function') cx.moveTo(m1.x, m1.y);
    if (typeof cx.quadraticCurveTo === 'function') cx.quadraticCurveTo(p1.x, p1.y, m2.x, m2.y);
    else if (typeof cx.lineTo === 'function') cx.lineTo(m2.x, m2.y);
    cx.lineWidth = w; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = pad.ink;
    if (typeof cx.stroke === 'function') cx.stroke();
  } catch (e) {}
}
function initSignPad() {
  const cv = $('sigpad'); if (!cv) return;
  const dpr = Math.max(2, Math.min(3, (typeof window !== 'undefined' && window.devicePixelRatio) || 2));
  let w = 320, h = 150;
  try { const r = cv.getBoundingClientRect(); if (r && r.width) w = r.width; if (r && r.height) h = r.height; } catch (e) {}
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  let cx = null;
  try { cx = cv.getContext ? cv.getContext('2d') : null; } catch (e) { cx = null; }
  if (!cx) return;
  const ink = sigInkColor();
  sigPad = { cv, cx, dpr, w, h, ink, pts: [], drawing: false, hasInk: false, lastW: 2.4 };
  try { cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.strokeStyle = ink; cx.fillStyle = ink; } catch (e) {}
  try { cx.clearRect(0, 0, cv.width, cv.height); } catch (e) {}
  const getPos = ev => {
    let r = { left: 0, top: 0, width: w, height: h };
    try { const rr = cv.getBoundingClientRect(); if (rr && rr.width) r = rr; } catch (e) {}
    const t = (ev && ev.touches && ev.touches[0]) || (ev && ev.changedTouches && ev.changedTouches[0]) || ev || {};
    const x = ((t.clientX != null ? t.clientX : 0) - (r.left || 0)) * ((cv.width || w) / (r.width || w));
    const y = ((t.clientY != null ? t.clientY : 0) - (r.top || 0)) * ((cv.height || h) / (r.height || h));
    return { x, y, t: Date.now(), p: t.pressure != null ? t.pressure : 0.5 };
  };
  const down = ev => {
    if (ev && ev.cancelable && ev.preventDefault) ev.preventDefault();
    sigPad.drawing = true; sigPad.pts = [getPos(ev)]; sigPad.hasInk = true; enableSignOk();
  };
  const move = ev => {
    if (!sigPad || !sigPad.drawing) return;
    if (ev && ev.cancelable && ev.preventDefault) ev.preventDefault();
    const q = getPos(ev);
    const pts = sigPad.pts; pts.push(q);
    if (pts.length >= 3) {
      const p0 = pts[pts.length - 3], p1 = pts[pts.length - 2], p2 = pts[pts.length - 1];
      const dist = Math.sqrt((p2.x - p1.x) * (p2.x - p1.x) + (p2.y - p1.y) * (p2.y - p1.y));
      const dt = Math.max(6, p2.t - p1.t);
      const speed = dist / dt;
      const base = sigPad.dpr;
      const wNow = Math.max(base * 1.2, Math.min(base * 4.8, base * (3.4 + (sigPad.lastW - 2.4) * 0.3 - Math.min(2.2, speed * 2.4))));
      sigPad.lastW = wNow / base;
      const m1 = padMid(p0, p1);
      const m2 = padMid(p1, p2);
      sigDrawSegment(sigPad, m1, p1, m2, wNow);
    }
  };
  const up = () => { if (sigPad) sigPad.drawing = false; };
  cv.onpointerdown = down; cv.onpointermove = move; cv.onpointerup = up; cv.onpointerleave = up; cv.onpointercancel = up;
  if (cv.addEventListener) {
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('click', ev => {
      if (sigPad && !sigPad.hasInk) {
        const q = getPos(ev);
        try { cx.beginPath(); cx.arc(q.x, q.y, 2.5 * dpr, 0, 7); cx.fillStyle = ink; cx.fill(); } catch (e) {}
        sigPad.hasInk = true; enableSignOk();
      }
    });
  }
  clearSig();
}
function enableSignOk() {
  const b = document.querySelector('#modal [data-action="sheetOk"]'); if (b) b.disabled = false;
  const ph = $('sigph'); if (ph && ph.style) ph.style.display = 'none';
  const cv = $('sigpad'); if (cv && cv.classList) cv.classList.add('inked');
}
function clearSig() {
  const cv = $('sigpad');
  const pad = sigPad;
  if (pad && pad.cx) { try { pad.cx.clearRect(0, 0, cv.width, cv.height); } catch (e) {} pad.pts = []; pad.hasInk = false; pad.drawing = false; }
  else if (cv && cv.getContext) { const cx = cv.getContext('2d'); if (cx) { try { cx.clearRect(0, 0, cv.width, cv.height); } catch (e) {} } }
  const b = document.querySelector('#modal [data-action="sheetOk"]'); if (b) b.disabled = true;
  const ph = $('sigph'); if (ph && ph.style) ph.style.display = '';
  if (cv && cv.classList) cv.classList.remove('inked');
}
function autoSign() {
  const pad = sigPad; if (!pad) return;
  const p = state && state.p; const name = (p && p.name) || 'PLAYER';
  try {
    const cx = pad.cx, dpr = pad.dpr;
    if (typeof cx.fillText === 'function') {
      if (cx.save) cx.save();
      const baseY = pad.h * 0.60;
      const fs = Math.max(26, Math.min(54, pad.h * 0.36));
      cx.font = `italic 900 ${fs}px "Snell Roundhand", "Bradley Hand", "Apple Chancery", "Apple SD Gothic Neo", "Pretendard", cursive`;
      cx.textBaseline = 'alphabetic';
      cx.textAlign = 'left';
      cx.fillStyle = pad.ink;
      cx.fillText(name, pad.w * 0.13, baseY);
      if (typeof cx.beginPath === 'function') {
        cx.beginPath();
        if (typeof cx.moveTo === 'function') cx.moveTo(pad.w * 0.10, baseY + pad.h * 0.13);
        if (typeof cx.quadraticCurveTo === 'function') cx.quadraticCurveTo(pad.w * 0.45, baseY + pad.h * 0.04, pad.w * 0.88, baseY + pad.h * 0.10);
        cx.lineWidth = Math.max(2, dpr * 1.1); cx.strokeStyle = pad.ink; cx.lineCap = 'round';
        if (typeof cx.stroke === 'function') cx.stroke();
      }
      if (cx.restore) cx.restore();
    } else {
      sigDrawSegment(pad, { x: pad.w * 0.15, y: pad.h * 0.55 }, { x: pad.w * 0.4, y: pad.h * 0.4 }, { x: pad.w * 0.62, y: pad.h * 0.58 }, dpr * 2.4);
      sigDrawSegment(pad, { x: pad.w * 0.62, y: pad.h * 0.58 }, { x: pad.w * 0.75, y: pad.h * 0.72 }, { x: pad.w * 0.86, y: pad.h * 0.5 }, dpr * 2.4);
    }
  } catch (e) {}
  pad.hasInk = true;
  enableSignOk();
}
function openSignModal(title, sub, cb) {
  openContractSign({ title, sub: sub || '', team: (state && state.p && state.p.team) || '', chips: [], onSigned: cb || (() => {}) });
}
/* v5.1 — 계약서 카드 + DPR 서명 패드. 취소/백드롭/Esc → 스냅샷 롤백(원자적 처리) */
function openContractSign(cfg) {
  cfg = cfg || {};
  const snap = JSON.parse(JSON.stringify(state));
  const chipsHtml = (cfg.chips || []).map(c => `<span class="ct-chip">${esc(c)}</span>`).join('');
  const body = `<div class="ct-card">
      <div class="ct-head">
        <span class="ct-emb">${emblemHTML(cfg.team || '', 'emb')}</span>
        <div class="ct-title"><small>${esc(cfg.kicker || '계약서')}</small><b>${esc(cfg.team || '')}</b></div>
        <span class="ct-seal">${esc(cfg.seal || 'SIGN')}</span>
      </div>
      ${chipsHtml ? `<div class="ct-chips">${chipsHtml}</div>` : ''}
      ${cfg.quote ? `<div class="ct-quote"><small>${esc(cfg.quoteBy || '구단 관계자 한마디')}</small><p>“${esc(cfg.quote)}”</p></div>` : ''}
      <div class="ct-padwrap">
        <div class="ct-padbar"><span>서명란</span><span class="ct-padbtns"><button type="button" class="ct-chipbtn" data-action="sigauto">✍️ 자동 서명</button><button type="button" class="ct-chipbtn" data-action="sigclear">지우기</button></span></div>
        <div class="ct-pad">
          <canvas id="sigpad" aria-label="서명 패드"></canvas>
          <div class="sigph" id="sigph">여기에 손가락으로 서명하세요</div>
          <span class="ct-padx" aria-hidden="true">✕</span>
        </div>
      </div>
      ${cfg.sub ? `<p class="ct-note">${esc(cfg.sub)}</p>` : ''}
    </div>`;
  openSheet({
    title: cfg.title || '계약서', hideOk: false, okText: '계약 확정', cancelText: '취소',
    body,
    onOk: () => { const f = cfg.onSigned; sigCb = null; if (typeof f === 'function') f(); },
    onCancel: () => {
      if (state) {
        state = snap;
        sigCb = null;
        decisionOpen = true;
        try { save(); } catch (e) {}
        renderGame(); renderFlow();
        toast('계약을 취소했어요 — 다시 선택할 수 있어요.');
      }
    }
  });
  sigCb = cfg.onSigned || null;
  const okBtn = document.querySelector('#modal [data-action="sheetOk"]');
  if (okBtn) okBtn.disabled = true;
  initSignPad();
}
/* ================= hidden admin unlock (v5.0 footer → 5 taps → code) ================= */
function onVerTap() {
  const now = Date.now();
  if (now - verTapTime < 5000) verTapCount++; else verTapCount = 1;
  verTapTime = now;
  if (verTapCount >= 5) { verTapCount = 0; openCodeModal(); }
}
function openCodeModal() {
  openSheet({
    title: '코드 입력', desc: '관리자 코드를 입력해 주세요.',
    body: `<div class="field"><label for="codeInput">코드</label><input id="codeInput" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="코드 입력"></div>`,
    cancelText: '취소', okText: '확인',
    onOk: () => { if (!submitCode()) { if (typeof setTimeout === 'function') setTimeout(openCodeModal, 30); } },
    onCancel: () => {}
  });
  const inp = $('codeInput');
  if (inp && typeof setTimeout === 'function') setTimeout(() => { try { inp.focus(); } catch (e) {} }, 50);
}
function submitCode() {
  const inp = $('codeInput');
  const v = (inp ? inp.value : '').trim().toLowerCase();
  if (v === ADMIN_CODE) {
    adminDefault = true;
    try { localStorage.setItem(ADMIN_KEY, '1'); } catch (e) {}
    if (state) {
      state.admin = true;
      if (!state.god) state.god = { season: false, always: false, noAging: false, injuryImmune: false, teamStr: {} };
      save(); renderGame();
    }
    closeSheet(); toast('확인되었습니다.');
    return true;
  }
  toast('코드가 올바르지 않습니다.');
  return false;
}
function lockAdmin() {
  adminDefault = false;
  try { localStorage.removeItem(ADMIN_KEY); } catch (e) {}
  if (state) { state.admin = false; if (navKey === 'admin') navKey = 'home'; save(); renderGame(); }
  toast('잠겼습니다.');
}

/* ================= delegated actions ================= */
function handleAction(action) {
  /* 1) unified bottom-sheet buttons — handled FIRST so they work even when state === null
        (the v4.2 bug: confirmNo/confirmYes/codeCancel/codeSubmit sat behind `if (!state) return`) */
  if (action === 'sheetCancel') { runSheetCancel(); return; }
  if (action === 'sheetOk') { runSheetOk(); return; }
  if (action === 'modalClose') { closeSheet(); return; }
  if (action === 'confirmNo') { runSheetCancel(); return; }
  if (action === 'confirmYes') { runSheetOk(); return; }
  if (action === 'codeCancel') { runSheetCancel(); return; }
  if (action === 'codeSubmit') { submitCode(); return; }
  if (action === 'sigclear') { clearSig(); return; }
  if (action === 'sigauto') { autoSign(); return; }
  if (action === 'sigconfirm') { runSheetOk(); return; }
  if (action === 'draftRevealSkip') { draftRevealSkip(); return; }
  if (action === 'draftRevealFail') { draftRevealFail(); return; }
  /* 2) screen-level actions that do not need a loaded career */
  if (action === 'themeToggle') { toggleTheme(); return; }
  if (action === 'import') { importSave(); return; }
  if (action === 'new') { startCreate(0); return; }
  if (action === 'reroll') { syncCreateFields(); rollCandidates(); renderCreate(); return; }
  if (action === 'create') { doCreate(); return; }
  if (action === 'save') { if (state) { save(); toast('저장했습니다.'); } return; }
  if (action === 'home') {
    closeSheet(); if (state) save(); cd = null; decisionOpen = false;
    document.body.dataset.screen = 'home'; showScreen('home'); renderHomeSlots();
    return;
  }
  /* 3) actions that need a loaded career */
  if (!state) return;
  if (action === 'startSeason') startSeason();
  else if (action === 'ackResult') ackResult();
  else if (action === 'skipAuto') skipAuto();
  else if (action === 'momentContinue') momentContinue();
  else if (action === 'climaxContinue') climaxContinue();
  else if (action === 'draftRevealContract') openOfferContract();
  else if (action === 'openProfileSheet') openProfileSheet();
  else if (action === 'profilePhotoReset') { if (state) { state.p.photo = null; save(); closeSheet(); renderGame(); toast('기본 아바타로 되돌렸어요.'); } }
  else if (action === 'showSummary') { if (state.result && state.result.stub) openDecisions(); else showSummary(); }
  else if (action === 'openDecisions') openDecisions();
  else if (action === 'closeFlow') closeFlow();
  else if (action === 'openFocusSheet') openFocusSheet();
  else if (action === 'openStandings') openStandings();
  else if (action === 'openSettings') openSettings();
  else if (action === 'exportSave') { closeSheet(); exportSave(); }
  else if (action === 'showEnding') { renderEnding(); showScreen('ending'); }
  else if (action === 'retireAsk') {
    if (state.p.phase === 'retired') { renderEnding(); showScreen('ending'); return; }
    confirmSheet('은퇴 선언', '정말 은퇴하시겠습니까? 이 결정은 되돌릴 수 없습니다.', {
      cancelText: '취소', okText: '은퇴하기', okKind: 'danger', onOk: () => retireDeclare()
    });
  }
  else if (action === 'retireNow') retireDeclare();
  else if (action === 'retireMore') retireMore();
  else if (action === 'postingYes') acceptPosting();
  else if (action === 'postingNo') declinePosting();
  else if (action === 'tradeNo') declineTrade();
  else if (action === 'adminLock') { lockAdmin(); }
  else if (action === 'copyResult') {
    const txt = buildShareText(state.p);
    const ta = $('shareBox');
    if (ta) {
      ta.classList.remove('hidden'); ta.value = txt;
      if (ta.style) ta.style.cssText = 'width:100%;min-height:170px;margin-top:10px;padding:12px;border-radius:12px;background:rgba(255,255,255,.06);color:#e3ebf7;border:1px solid rgba(255,255,255,.14);font-size:12px;line-height:1.6';
      try { ta.focus(); ta.select(); } catch (e) {}
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).catch(() => {}); } catch (e) {}
    toast('결과 카드가 열렸어요 — 길게 눌러 복사하세요!');
  }
  else if (action === 'newFromEnding') { showScreen('home'); startCreate(0); }
}

/* ================= delegated click ================= */
function handleClick(e) {
  if (e && e.target && e.target.id === 'modalBg') { runSheetCancel(); return; }
  const t = e.target;
  if (!t || !t.closest) return;
  const load = t.closest('[data-load]');
  if (load) { loadSlot(Number(load.dataset.load)); return; }
  const newslot = t.closest('[data-newslot]');
  if (newslot) { startCreate(Number(newslot.dataset.newslot)); return; }
  const tabBtn = t.closest('#tabs button');
  if (tabBtn) {
    navKey = tabBtn.dataset.nav || 'home';
    decisionOpen = false;
    renderGame(); scrollTopSoon();
    return;
  }
  // v5.1 — custom picker sheet, photo reset, season moments, climax, profile avatar
  const pickerOpt = t.closest('[data-pickeropt]');
  if (pickerOpt) { applyPickerIdx(Number(pickerOpt.dataset.pickeropt)); return; }
  if (t.closest('[data-pickercustom]')) { pickerState = null; closeSheet(); openCustomSchoolSheet(); return; }
  const cdpf = t.closest('[data-cdpickfield]');
  if (cdpf && cd) { syncCreateFields(); openCreatePicker(cdpf.dataset.cdpickfield); return; }
  if (t.closest('[data-cdphotoreset]') && cd) { cd.photo = null; renderCreate(); return; }
  const momentOpt = t.closest('[data-momentopt]');
  if (momentOpt) { chooseMomentOpt(Number(momentOpt.dataset.momentopt)); return; }
  const climOpt = t.closest('[data-climaxopt]');
  if (climOpt) { chooseClimaxOpt(Number(climOpt.dataset.climaxopt)); return; }
  const profAv = t.closest('[data-profileav]');
  if (profAv && state) { state.p.avatarIdx = resolveAvatarIdx(Number(profAv.dataset.profileav)); state.p.photo = null; closeSheet(); save(); renderGame(); toast('기본 아바타로 변경했어요.'); return; }
  // creation controls
  if (t.closest('[data-cdback]')) { cdBack(); return; }
  if (t.closest('[data-cdnext]')) { cdNext(); return; }
  if (t.closest('[data-cdrand]')) { cdRandom(); return; }
  const avpick = t.closest('[data-avpick]');
  if (avpick && cd) { syncCreateFields(); cd.avatar = Number(avpick.dataset.avpick); renderCreate(); return; }
  const cdseg = t.closest('[data-cdseg]');
  if (cdseg && cd) { syncCreateFields(); if (cdseg.dataset.cdseg === 'hand') cd.hand = cdseg.dataset.v; renderCreate(); return; }
  const cdpick = t.closest('[data-cdpick]');
  if (cdpick && cd) {
    syncCreateFields();
    const k = cdpick.dataset.cdpick, v = cdpick.dataset.cdv;
    if (k === 'position') { if (cd.position !== v) { cd.position = v; cd.role = rolesFor(v)[0]; rollCandidates(); } }
    else if (k === 'style') cd.style = v;
    renderCreate(); return;
  }
  const cdcand = t.closest('[data-cdcand]');
  if (cdcand && cd) { syncCreateFields(); cd.candIdx = Number(cdcand.dataset.cdcand); cd.focus = []; renderCreate(); return; }
  const cdfocus = t.closest('[data-cdfocus]');
  if (cdfocus && cd) {
    syncCreateFields();
    const k = cdfocus.dataset.cdfocus;
    if (cd.focus.includes(k)) cd.focus = cd.focus.filter(x => x !== k);
    else if (cd.focus.length >= 2) { cd.focus.shift(); cd.focus.push(k); toast('최대 2개 — 먼저 고른 항목을 바꿨어요'); }
    else cd.focus.push(k);
    renderCreate(); return;
  }
  // focus sheet option toggle
  const focusOpt = t.closest('[data-focusopt]');
  if (focusOpt && state) {
    const k = focusOpt.dataset.focusopt;
    if (focusDraft.includes(k)) focusDraft = focusDraft.filter(x => x !== k);
    else if (focusDraft.length >= 2) { focusDraft.shift(); focusDraft.push(k); }
    else focusDraft.push(k);
    const btns = document.querySelectorAll('#modal [data-focusopt]');
    if (btns && btns.forEach) btns.forEach(b => {
      const on = focusDraft.includes(b.dataset.focusopt);
      b.classList.toggle('selected', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    return;
  }
  const decRow = t.closest('[data-decrow]');
  if (decRow) { openDecisionSheet(Number(decRow.dataset.decrow)); return; }
  const trainBtn = t.closest('[data-train]');
  if (trainBtn) { doTraining(trainBtn.dataset.train); return; }
  const opBtn = t.closest('[data-op]');
  if (opBtn) { handleOp(opBtn.dataset.op, opBtn.dataset); return; }
  if (t.closest('#verTap')) { onVerTap(); return; }
  const actionBtn = t.closest('[data-action]');
  if (actionBtn) { handleAction(actionBtn.dataset.action); return; }
}
function handleInput(e) {
  if (!cd || !e.target) return;
  if (e.target.id === 'playerName') cd.name = e.target.value;
  else if (e.target.id === 'cdNumber') cd.number = clamp(parseInt(e.target.value, 10) || 0, 0, 99);
}
function handleChange(e) {
  if (!e || !e.target) return;
  const id = e.target.id;
  if (id === 'cdPhotoInput' || id === 'playerPhotoInput') {
    const f = e.target.files && e.target.files[0];
    handlePhotoFile(f);
    return;
  }
  if (!cd) return;
  // v5.1: 생성 화면의 모든 선택은 커스텀 하단 시트 피커(handleClick)로 처리한다.
}

/* ================= boot ================= */
function boot() {
  try { adminDefault = localStorage.getItem(ADMIN_KEY) === '1'; } catch (e) { adminDefault = false; }
  applyTheme(currentTheme());
  readSlots();
  renderHomeSlots();
  document.addEventListener('click', handleClick);
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleChange);
  if (typeof window !== 'undefined' && window.addEventListener) {
    window.addEventListener('beforeunload', () => { if (state) save(); });
  }
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('keydown', e => {
      if (e && e.key === 'Escape') {
        const bg = $('modalBg');
        if (bg && bg.classList && bg.classList.contains('open')) runSheetCancel();
      }
    });
  }
}
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { calcOvr, simBat, simPit, applyGrowth, evaluateAwards, endingTier, legacyScore, LV };
}
})();
