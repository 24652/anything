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
function fmtAvg(x) { return f3(x); }
function fmtEra(x) { return Number(x).toFixed(2); }

function makePlayer(o) {
  return {
    name: o.name, nation: o.nation, hand: o.hand, position: o.position, role: o.role, style: o.style, arch: o.arch,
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
const AV_PALETTES = [
  { bg: '#2f7bf6', jersey: '#e8edf7', trim: '#2f7bf6', skin: '#f3c9a3', hair: '#1d2027', style: 'short', acc: 'cap', cap: '#16233b' },
  { bg: '#1f9d61', jersey: '#0f2c3f', trim: '#7ad6a7', skin: '#e7b68c', hair: '#2a1a10', style: 'buzz', acc: 'none', cap: '#0f2c3f' },
  { bg: '#e07a3f', jersey: '#f5efe2', trim: '#e07a3f', skin: '#f6d2b0', hair: '#3b2415', style: 'side', acc: 'glasses', cap: '#e07a3f' },
  { bg: '#8452d1', jersey: '#1c2230', trim: '#b99cf0', skin: '#c98f63', hair: '#12100e', style: 'curly', acc: 'none', cap: '#8452d1' },
  { bg: '#c94f5f', jersey: '#f2f4f8', trim: '#c94f5f', skin: '#f3c9a3', hair: '#0f1116', style: 'short', acc: 'headband', cap: '#5b1620' },
  { bg: '#1d8fa8', jersey: '#e9eef5', trim: '#1d8fa8', skin: '#a56a3f', hair: '#100d0b', style: 'buzz', acc: 'eyeblack', cap: '#0e2a33' },
  { bg: '#c9a227', jersey: '#1b2233', trim: '#f3d27a', skin: '#f6d2b0', hair: '#6b4a1f', style: 'side', acc: 'none', cap: '#1b2233' },
  { bg: '#4b63c9', jersey: '#f4f1ea', trim: '#4b63c9', skin: '#e7b68c', hair: '#2b1a10', style: 'curly', acc: 'none', cap: '#4b63c9' },
  { bg: '#d9683b', jersey: '#ffffff', trim: '#d9683b', skin: '#8f5a34', hair: '#0d0b09', style: 'short', acc: 'headband', cap: '#7a2f12' },
  { bg: '#2f9e8f', jersey: '#f0f5f4', trim: '#2f9e8f', skin: '#f3c9a3', hair: '#402b1c', style: 'side', acc: 'eyeblack', cap: '#12463f' },
  { bg: '#b4478f', jersey: '#f5eff3', trim: '#e58ac8', skin: '#e0a97c', hair: '#1a1116', style: 'buzz', acc: 'glasses', cap: '#b4478f' },
  { bg: '#3a6ea5', jersey: '#14233a', trim: '#8fb8ff', skin: '#f0c19a', hair: '#231912', style: 'curly', acc: 'cap', cap: '#14233a' }
];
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
function avatarSVG(i) {
  const idx = resolveAvatarIdx(i);
  const a = AV_PALETTES[idx];
  const hair = a.style === 'buzz'
    ? `<path d="M18 26 q0 -15 14 -15 t14 15 q-3 -7 -14 -7 t-14 7z" fill="${a.hair}"/>`
    : a.style === 'side'
      ? `<path d="M17 27 q0 -17 15 -17 q14 0 15 15 q-10 -6 -20 -4 q-6 1 -10 6z" fill="${a.hair}"/>`
      : a.style === 'curly'
        ? `<path d="M17 27 q-2 -17 15 -17 q16 0 15 17 q-5 -9 -15 -9 t-15 9z" fill="${a.hair}"/><circle cx="19" cy="20" r="5" fill="${a.hair}"/><circle cx="27" cy="15" r="5.5" fill="${a.hair}"/><circle cx="37" cy="15" r="5.5" fill="${a.hair}"/><circle cx="45" cy="20" r="5" fill="${a.hair}"/>`
        : `<path d="M18 27 q-1 -16 14 -16 t14 16 q-5 -9 -14 -9 t-14 9z" fill="${a.hair}"/>`;
  const cap = a.acc === 'cap'
    ? `<path d="M17 24 q0 -16 15 -16 t15 16 q-15 -6 -30 0z" fill="${a.cap}"/><path d="M30 22 q16 -3 22 4 q-11 0 -22 -1z" fill="${a.cap}"/>`
    : '';
  const glasses = a.acc === 'glasses'
    ? `<rect x="22" y="26" width="8" height="5" rx="2" fill="none" stroke="#0e1116" stroke-width="1.6"/><rect x="34" y="26" width="8" height="5" rx="2" fill="none" stroke="#0e1116" stroke-width="1.6"/><path d="M30 28.5 h4" stroke="#0e1116" stroke-width="1.6"/>`
    : '';
  const headband = a.acc === 'headband' ? `<rect x="18" y="20" width="28" height="4" rx="2" fill="${a.trim}"/>` : '';
  const eyeblack = a.acc === 'eyeblack' ? `<rect x="22" y="29" width="7" height="3" rx="1.5" fill="#161a20"/><rect x="35" y="29" width="7" height="3" rx="1.5" fill="#161a20"/>` : '';
  const eyes = a.acc === 'glasses' || a.acc === 'eyeblack' ? '' : `<circle cx="26" cy="29" r="1.8" fill="#1a1d24"/><circle cx="38" cy="29" r="1.8" fill="#1a1d24"/>`;
  const mouth = `<path d="M27 36 q5 4 10 0" stroke="#7a4a3a" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 64 64" role="img" aria-label="선수 아바타 ${idx + 1}"><rect width="64" height="64" fill="${a.bg}"/><path d="M8 64 q3 -17 24 -17 t24 17 z" fill="${a.jersey}"/><path d="M26 47 l6 9 l6 -9 z" fill="${a.trim}"/><rect x="27" y="39" width="10" height="9" rx="4" fill="${a.skin}" opacity=".92"/><circle cx="32" cy="28" r="14" fill="${a.skin}"/>${hair}${cap}${headband}${eyeblack}${eyes}${glasses}${mouth}</svg>`;
}
const RAND_NAMES = ['김슬램', '박홈런', '이볼트', '최에이스', '정미러', '한태풍', '오타니2세', '전설준비생', '강견', '윤슬러'];
const START_LEAGUES = [
  { id: 'kr', name: '대한민국 · KBO 고교', school: '북부고등학교' },
  { id: 'us', name: '미국 · MLB 유망주', school: '미국 고교 아카데미' }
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
    step: 0, avatar: rnd(0, AV_COUNT - 1), name: '', number: 7, nation: '대한민국', hand: '우투우타',
    position: 'batter', role: BAT_POSITIONS[0], height: 180, weight: 75, startLeague: 'kr', school: '북부고등학교',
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
  const avs = Array.from({ length: AV_COUNT }, (_, i) => `<button class="av ${i === c.avatar ? 'selected' : ''}" data-avpick="${i}" aria-label="아바타 ${i + 1}">${avatarSVG(i)}</button>`).join('');
  return `<div class="subdate">고1, 16세에서 시작해요</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 1/4 · 아바타</div><h1>선수의 모습을<br>골라 주세요</h1></div>
  <div class="panel">
    <div class="avpreview"><div class="bigav">${avatarSVG(c.avatar)}</div><div><b>내 선수의 모습</b><div class="muted">등번호 ${c.number}번 · ${c.hand} · ${c.position === 'pitcher' ? '투수' : c.position === 'two' ? '투타겸업' : '야수'}</div></div></div>
    <div class="avgrid">${avs}</div>
  </div>`;
}
function stepInfo() {
  const c = cd;
  const types = [['batter', '야수', '타격과 수비로 주전 경쟁'], ['pitcher', '투수', '선발·중간·마무리'], ['two', '투타겸업', '타석과 마운드를 모두 책임']]
    .map(([v, l, d]) => `<button class="pick ${c.position === v ? 'selected' : ''}" data-cdpick="position" data-cdv="${v}"><b>${l}</b><small>${d}</small></button>`).join('');
  const roles = rolesFor(c.position);
  const roleOpts = roles.map(r => `<option ${r === c.role ? 'selected' : ''}>${r}</option>`).join('');
  const hands = ['우투우타', '우투좌타', '좌투좌타', '좌투우타'].map(h => `<button data-cdseg="hand" data-v="${h}" class="${c.hand === h ? 'on' : ''}">${h}</button>`).join('');
  const heights = []; for (let h = 165; h <= 195; h += 5) heights.push(h);
  const weights = []; for (let w = 60; w <= 100; w += 5) weights.push(w);
  const hOpts = heights.map(h => `<option ${h === c.height ? 'selected' : ''}>${h}</option>`).join('');
  const wOpts = weights.map(w => `<option ${w === c.weight ? 'selected' : ''}>${w}</option>`).join('');
  const nations = ['대한민국', '미국', '일본', '대만', '도미니카공화국'].map(n => `<option ${n === c.nation ? 'selected' : ''}>${n}</option>`).join('');
  const lgOpts = START_LEAGUES.map(l => `<option value="${l.id}" ${c.startLeague === l.id ? 'selected' : ''}>${l.name}</option>`).join('');
  return `<div class="subdate">고1, 16세에서 시작해요</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 2/4 · 기본 정보</div><h1>어떤 선수로<br>살아볼까요?</h1></div>
  <div class="panel">
    <div class="namegrid">
      <div class="namecard"><label for="playerName">이름</label><input id="playerName" maxlength="12" value="${esc(c.name)}" placeholder="이름 또는 닉네임" autocomplete="off"></div>
      <div class="namecard"><label for="cdNumber">등번호</label><input id="cdNumber" type="number" min="0" max="99" value="${c.number}" inputmode="numeric"></div>
    </div>
    <div class="rowfield"><span class="rl">포지션</span><select id="role">${roleOpts}</select></div>
    <div class="rowfield"><span class="rl">투타</span><div class="seg">${hands}</div></div>
    <div class="rowfield"><span class="rl">키 · 몸무게</span><span><select id="cdHeight" aria-label="키">${hOpts}</select> cm · <select id="cdWeight" aria-label="몸무게">${wOpts}</select> kg</span></div>
    <div class="rowfield"><span class="rl">국적</span><select id="nationality">${nations}</select></div>
    <div class="rowfield"><span class="rl">시작 리그</span><select id="startLeague">${lgOpts}</select></div>
    <div class="rowfield"><span class="rl">출신 학교</span><span>🏫 ${esc(c.school)}</span></div>
  </div>
  <div class="panel"><h3 style="margin-top:0">선수 유형</h3><div class="picks">${types}</div></div>`;
}
function stepCandidates() {
  const c = cd, cand = c.candidates[c.candIdx];
  const keys = c.position === 'pitcher' ? PIT_KEYS : c.position === 'batter' ? BAT_KEYS : BAT_KEYS.concat(PIT_KEYS);
  const candHTML = c.candidates.map((x, i) => {
    const bars = keys.map(k => `<div class="minibar"><span>${SKILL[k]}</span><div class="bar"><i style="width:${getStat(x, k)}%"></i></div><strong>${getStat(x, k)}</strong></div>`).join('');
    return `<button class="cand ${i === c.candIdx ? 'selected' : ''}" data-cdcand="${i}">
      <div class="candtop"><b>${x.arch.name}</b><span class="ovr">${x.ovr}</span></div>
      <span class="arche">${esc(x.arch.tag)}</span>
      <div class="potline">잠재력 <b>${x.potGrade}</b> · 성장 유형 <b>${GROWTH_TRAITS[x.trait].name}</b></div>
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
  const styleOpts = STYLES.map(s => `<option value="${s.id}" ${c.style === s.id ? 'selected' : ''}>${s.name} · ${s.desc}</option>`).join('');
  const slotOpts = [0, 1, 2].map(i => `<option value="${i}" ${c.slot === i ? 'selected' : ''}>커리어 슬롯 ${i + 1}${slots[i] ? ' (기존 커리어 덮어씀)' : ''}</option>`).join('');
  return `<div class="subdate">${esc(c.name || '내 선수')} · ${c.role} · ${c.hand}</div>
  <div class="headline"><div class="tag">PLAYER CREATION · 4/4 · 집중 육성</div><h1>집중해서 키울 능력치를<br>골라 주세요</h1><p>최대 2개까지 고를 수 있어요. 고른 능력치는 훈련과 시즌 성장에서 큰 폭으로 자라고, 커리어 중 전환점에서 바꿀 수 있어요.</p></div>
  <div class="panel">
    <div class="focuslist">${rows}</div>
  </div>
  <div class="panel">
    <div class="rowfield"><span class="rl">성장 성향</span><select id="styleSel">${styleOpts}</select></div>
    <div class="rowfield"><span class="rl">저장 슬롯</span><select id="slotSelect">${slotOpts}</select></div>
    <div class="rowfield"><span class="rl">오버롤</span><span>${cand.ovr} · 잠재력 ${cand.potGrade}</span></div>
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
  if (v('nationality') != null) cd.nation = v('nationality');
  if (v('role') != null) cd.role = v('role');
  if (v('styleSel') != null) cd.style = v('styleSel');
  if (v('slotSelect') != null && v('slotSelect') !== '') cd.slot = Number(v('slotSelect'));
  if (v('startLeague') != null) { cd.startLeague = v('startLeague'); const sl = START_LEAGUES.find(x => x.id === cd.startLeague) || START_LEAGUES[0]; cd.school = sl.school; }
  if (v('cdHeight') != null) cd.height = Number(v('cdHeight'));
  if (v('cdWeight') != null) cd.weight = Number(v('cdWeight'));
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
  cd.name = pick(RAND_NAMES);
  cd.number = rnd(1, 99);
  cd.hand = pick(['우투우타', '우투좌타', '좌투좌타', '좌투우타']);
  cd.height = rnd(33, 39) * 5;
  cd.weight = rnd(13, 19) * 5;
  cd.style = pick(STYLES).id;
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
  p.team = cd.school; p.startLeague = cd.startLeague;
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
  const gp = Math.round(cfg.games * share);
  if (gp < 2) return null;
  const pa = Math.round(gp * (4.15 + nz(0.2)));
  const ab = Math.max(1, Math.round(pa * 0.895));
  const t = nz(1);
  let avg = cfg.baseAvg + (b.contact - cfg.par) * 0.0023 + t * 0.028;
  avg = clamp(avg, 0.120, 0.450);
  const hrRate = clamp(0.012 + (b.power - cfg.par) * 0.0017 + t * 0.008, 0.002, 0.12);
  const hits = Math.round(ab * avg);
  let hr = Math.min(hits, Math.round(ab * hrRate));
  const iso = clamp(0.085 + (b.power - cfg.par) * 0.0043 + t * 0.04, 0.02, 0.36);
  const slg = clamp(avg + iso, avg, 0.850);
  const bbRate = clamp(0.075 + (b.eye - cfg.par) * 0.0017 + t * 0.012, 0.025, 0.24);
  const bb = Math.round(ab * bbRate / (1 - bbRate));
  const hbp = Math.round(pa * 0.009), sf = Math.round(pa * 0.008);
  const obp = clamp((hits + bb + hbp) / (ab + bb + hbp + sf), 0.20, 0.60);
  const rbi = Math.max(hr, Math.round(hits * 0.36 + hr * 1.05 + nz(4)));
  const runs = Math.max(0, Math.round(hits * 0.48 + hr * 0.75 + bb * 0.35 + (b.speed - 50) * 0.12));
  const sbRate = clamp((b.speed - 50) * 0.0022, 0, 0.09);
  const sb = Math.round(pa * sbRate * (0.6 + Math.random() * 0.8));
  return { gp, pa, ab, h: hits, hr, rbi, r: runs, sb, bb, avg, obp, slg, ops: obp + slg };
}
function simPit(p, cfg, share) {
  const q = p.pit;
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
  const era = clamp(cfg.baseEra + (cfg.par - skill) * 0.058 + t * 0.55, 0.55, 10.5);
  const whip = clamp(1.28 - (q.control - cfg.par) * 0.0068 - (q.command - cfg.par) * 0.0025 + t * 0.09, 0.65, 2.2);
  const k9 = clamp(6.3 + (q.velo - cfg.par) * 0.08 + (q.break - cfg.par) * 0.055 + t * 0.8, 3.0, 15.0);
  const so = Math.round(ip * k9 / 9);
  let w = 0, l = 0;
  if (role === 'SP') {
    const dec = Math.round(gs * 0.7);
    const wp = clamp(0.5 + (cfg.teamStr - 0.5) * 1.0 + (cfg.baseEra - era) * 0.07, 0.2, 0.88);
    w = Math.round(dec * wp); l = Math.max(0, dec - w);
  } else { w = Math.round(g * 0.07); l = Math.round(g * 0.05); }
  if (role === 'CP') sv = Math.round(g * 0.7 * clamp(0.6 + (skill - cfg.par) * 0.008 + (cfg.teamStr - 0.5) * 0.5, 0.25, 0.93));
  else if (role === 'RP') sv = Math.round(g * 0.05);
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
  const contrib = (p.overall - cfg.par) * 0.0016 * share + (perf - 0.5) * 0.03;
  const wpct = clamp(0.5 + (cfg.teamStr - 0.5) + contrib + nz(0.05), 0.18, 0.82);
  const wins = Math.round(cfg.games * wpct);
  const playoff = wpct >= 0.535;
  let champ = false;
  if (playoff) champ = chance(clamp(0.16 + (cfg.teamStr - 0.5) * 1.4 + (p.overall - cfg.par) * 0.006 * share, 0.05, 0.55));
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
      const v = (b.ops - 0.720) * 120 + (b.hr - 15) * 0.9 + (b.rbi - 50) * 0.28 + b.sb * 0.15 + (b.gp / cfg.games) * 12 + (team.champ ? 7 : 0) + (clutchMod || 0) * 3;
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
      const v = (4.60 - q.era) * 30 + q.so * 0.16 + q.w * 1.6 - q.l * 0.4 + q.sv * 0.9 + (q.ip >= 120 ? 8 : 0) + (team.champ ? 7 : 0) + (clutchMod || 0) * 3;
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
  pts = clamp(pts, 0, 7);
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
function simulateSeries(teamStrength, opponentStrength, myOverall, isBatter, forceWin) {
  const cl = (v, mn, mx) => Math.max(mn, Math.min(mx, v));
  let myWins = 0, oppWins = 0;
  const games = [];
  const strengthDiff = teamStrength - opponentStrength; // 0.43 ~ 0.61
  const playerBonus = (myOverall - 66) * 0.004;
  const myWinChance = cl(0.5 + strengthDiff * 2.4 + playerBonus, 0.18, 0.82);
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
  const mvp = winner === 'my' && (forceWin || Math.random() < cl(0.22 + (myOverall - 50) * 0.008, 0.05, 0.85));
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
    3: { out: '끝내기 홈런!!', cls: 'great', fx: '전광판이 환호로 뒤집혔다. 역사에 남을 한 방이다!' },
    2: { out: '결승 적시타!', cls: 'ok', fx: '좌중간을 가르는 깔끔한 안타. 주자가 홈을 밟았다!' },
    1: { out: '잘 맞았지만… 중견수 정면', cls: 'bad', fx: '타구가 정확히 중견수 글러브로 빨려 들어갔다.' },
    0: { out: '헛스윙 삼진…', cls: 'awful', fx: '고개를 숙였다. 다음 기회를 기약한다.' }
  },
  pit: {
    3: { out: '삼진!! 경기 끝!', cls: 'great', fx: '주먹을 불끈 쥐었다. 완벽한 승부였다!' },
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
function tryPromote(p, cfg, ovr, r) {
  if (p.league === 'KBO') {
    // futures → 1군
    const t = 57 + rnd(0, 3);
    if (ovr >= t && chance(clamp(0.35 + (ovr - t) * 0.03 + (p.coachTrust - 50) * 0.004, 0.15, 0.85))) {
      p.phase = 'pro'; p.levelName = '1군'; p.contract = Math.max(2, p.contract); p.rookieFlag = true; p.yearsAtTeam = 0;
      r.promotedTo = 'KBO 1군';
      r.promoteNote = `${p.team} 1군 콜업! 퓨처스리그에서의 활약을 인정받았다.`;
      news(`📣 ${p.name}, ${p.team} 1군 콜업!`, 'news');
      story(`${p.year}년, ${p.team} 1군에 콜업됐다.`);
      return true;
    }
    return false;
  }
  // MLB minors: R → A → AA → AAA → MLB
  const thresholds = [59, 64, 69, 74];
  const t = thresholds[p.level] || 74;
  if (ovr >= t && chance(clamp(0.38 + (ovr - t) * 0.03 + (p.coachTrust - 50) * 0.004, 0.15, 0.88))) {
    if (p.level < 3) {
      p.level++;
      p.levelName = ['루키리그', '싱글A', '더블A', '트리플A'][p.level];
      r.promotedTo = p.levelName;
      r.promoteNote = `좋은 성적을 인정받아 ${p.levelName}로 승격했다.`;
      news(`📣 ${p.name}, ${p.levelName} 승격!`, 'news');
    } else {
      p.phase = 'pro'; p.levelName = '메이저리그'; p.rookieFlag = true;
      r.promotedTo = '메이저리그';
      r.promoteNote = '트리플A에서의 활약 끝에 메이저리그 콜업을 받았다! 꿈의 무대다.';
      news(`📣 ${p.name}, 메이저리그 콜업!`, 'news');
      story(`${p.year}년, 마침내 메이저리그 무대에 섰다.`);
    }
    return true;
  }
  return false;
}

/* ================= post-season decisions ================= */
function resolveRoute(route) {
  const p = state.p, r = state.result; if (!r || !r.needRoute) return;
  let sigTitle = null;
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
  } else if (route === 'kbo') {
    const score = p.overall + rnd(-5, 7) + (p.scout || 0);
    p.scout = 0;
    if (score < 50) {
      r.routeOutcome = '아쉽게도 이번 KBO 신인 드래프트에서 지명을 받지 못했습니다.';
      r.routeFallback = ['college', 'indie'];
      r.routeFail = true;
      return;
    }
    const rndNum = clamp(9 - Math.floor((score - 50) / 5) + rnd(-1, 1), 1, 10);
    const team = p.phase === 'indie' ? pick(KBO_TEAMS)[0] : pick(KBO_TEAMS)[0];
    p.phase = 'minor'; p.league = 'KBO'; p.team = team; p.level = 0; p.levelName = '퓨처스리그';
    p.yearsAtTeam = 0;
    p.contract = 4;
    p.salary = 3000 + (10 - rndNum) * 900 + rnd(0, 500);
    p.training = 2;
    r.needRoute = false;
    r.routeOutcome = `${team}, ${p.name} 선수를 ${rndNum}라운드에 지명! ${p.salary.toLocaleString()}만 원 연봉으로 퓨처스리그에서 프로 커리어를 시작합니다.`;
    news(`⚾ ${p.year} KBO 신인 드래프트: ${p.name}, ${rndNum}라운드 ${team} 지명!`, 'news');
    story(`${p.year}년 KBO 신인 드래프트 ${rndNum}라운드로 ${team}에 지명됐다.`);
    sigTitle = `${team} 입단 계약`;
  } else if (route === 'mlb') {
    const pass = p.overall + rnd(-6, 12) >= 68;
    if (!pass) {
      r.routeOutcome = '해외 구단과의 계약 협상이 결렬됐습니다. 다른 길을 선택해 주세요.';
      r.routeFallback = ['kbo', 'college', 'indie'];
      r.routeFail = true;
      return;
    }
    const team = pick(MLB_TEAMS)[0];
    p.phase = 'minor'; p.league = 'MLB'; p.team = team; p.level = 0; p.levelName = '루키리그';
    p.contract = 3; p.salary = rnd(30, 220) * 1000; p.yearsAtTeam = 0; p.training = 2;
    r.needRoute = false;
    r.routeOutcome = `${team}과 국제 계약을 맺고 루키리그에 입단했습니다. 계약금 ${moneyText(p, p.salary)}. 메이저리그를 향한 도전이 시작됩니다.`;
    news(`🇺🇸 ${p.name}, ${team}와 국제 계약! 루키리그부터 시작한다`, 'news');
    story(`${p.year}년, ${team}과 계약하고 루키리그에 입단했다.`);
    sigTitle = `${team} 국제 계약`;
  }
  if (sigTitle) openSignModal(sigTitle, r.routeOutcome, () => afterDecision());
  else { afterDecision(); }
}
function chooseFA(i) {
  const p = state.p, r = state.result; if (!r || !r.fa) return;
  const o = r.faOffers[i]; if (!o) return;
  p.team = o.team; p.contract = o.years; p.salary = o.salary; p.yearsAtTeam = 0;
  p.fatigue = clamp(p.fatigue - 10, 0, 100);
  r.fa = false; r.faOutcome = `${o.team}과 ${o.years}년 · 연봉 ${moneyText(p, o.salary)}에 계약했습니다.`;
  news(`${p.name}, ${o.team}과 ${o.years}년 계약 (연봉 ${moneyText(p, o.salary)})`, 'news');
  story(`${p.year}년, ${o.team}과 ${o.years}년 계약을 맺었다.`);
  openSignModal(`${o.team} FA 계약`, r.faOutcome, () => afterDecision());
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
  const old = p.team; p.team = team; p.yearsAtTeam = 0; p.coachTrust = clamp(p.coachTrust + rnd(2, 8), 10, 99);
  p.salary = Math.round(p.salary * 1.08); p.fatigue = clamp(p.fatigue - 8, 0, 100);
  r.trade = false; r.tradeOutcome = `${old}에서 ${team}(으)로 트레이드됐습니다. 새 팀에서 다시 경쟁합니다.`;
  news(`🔄 ${p.name}, ${old} → ${team} 트레이드', 'news'`.replace(/', 'news'/, ''), 'news');
  story(`${p.year}년, 트레이드로 ${old}에서 ${team}로 이적했다.`);
  openSignModal(`${team} 트레이드`, r.tradeOutcome, () => afterDecision());
}
function declineTrade() {
  const r = state.result; if (!r || !r.trade) return;
  r.trade = false; r.tradeOutcome = '트레이드를 거절하고 현재 팀에 남기로 했습니다.';
  afterDecision();
}
function acceptPosting() {
  const p = state.p, r = state.result; if (!r || !r.posting) return;
  const team = pick(MLB_TEAMS)[0];
  p.league = 'MLB'; p.phase = 'minor'; p.team = team; p.level = 3; p.levelName = '트리플A';
  p.contract = 3; p.salary = Math.max(200000, Math.round(marketSalary({ ...p, league: 'MLB' })));
  p.yearsAtTeam = 0; p.fatigue = clamp(p.fatigue - 10, 0, 100); p.training = 2;
  r.posting = false; r.postingOutcome = `포스팅을 통해 ${team}과 계약! 트리플A에서 메이저리그 콜업을 노립니다.`;
  news(`🇺🇸 포스팅 성공! ${p.name}, ${team}과 계약`, 'news');
  story(`${p.year}년, 포스팅으로 ${team}에 입단해 메이저리그 무대에 도전한다.`);
  openSignModal(`${team} 포스팅 계약`, r.postingOutcome, () => afterDecision());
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
  const cfg = { key: ctx.key, label: ctx.label, games: ctx.games, par: ctx.par, baseAvg: ctx.baseAvg, baseSlg: ctx.baseSlg, baseEra: ctx.baseEra, pro: ctx.pro, teamStr: ctx.teamStr };
  const share = ctx.share, two = p.position === 'two';
  const b = p.position !== 'pitcher' ? simBat(p, cfg, share * (two ? 0.9 : 1)) : null;
  const q = p.position !== 'batter' ? simPit(p, cfg, share * (two ? 0.9 : 1)) : null;
  const perf = perfOf(b, q);
  const team = simTeam(p, cfg, share, perf);
  const godSeason = !!(state.god && (state.god.season || state.god.always));
  const prevOvr = p.overall;
  const yearNow = p.year, ageNow = p.age;

  const awards = [];
  if (cfg.pro) {
    if (godSeason) {
      /* 신계 시즌: 정규 성적을 전설급으로 덮어쓰고 전 부문 수상 + 스윕 우승 */
      if (b) { b.avg = 0.412; b.h = Math.round(b.ab * 0.412); b.hr = 62; b.rbi = 158; b.sb = Math.max(b.sb, 40); b.r = 132; b.obp = 0.520; b.slg = 0.850; b.ops = 1.370; }
      if (q) { q.era = 1.21; q.w = 22; q.l = 1; q.so = 255; q.sv = Math.max(q.sv, 45); q.whip = 0.78; q.ip = Math.max(q.ip, 186); q.er = Math.round(q.era * q.ip / 9); }
      team.wins = Math.round(cfg.games * 0.69); team.losses = cfg.games - team.wins; team.wpct = 0.69; team.playoff = true; team.champ = true;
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
    const oppT = pick(poolS);
    series = simulateSeries(cfg.teamStr, teamStrength(cfg.key === 'MLB' ? 'MLB' : 'KBO', oppT), p.overall, p.position !== 'pitcher', godSeason);
    series.opp = oppT;
    series.name = cfg.key === 'MLB' ? '월드시리즈' : '한국시리즈';
    team.champ = series.winner === 'my';
  }
  let champ = !!team.champ;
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
    final = {
      name: series.name, opp: series.opp, my: series.myWins, oppW: series.oppWins,
      champ: series.winner === 'my', mvp: series.mvp, games: series.games,
      hero: (series.games[series.games.length - 1] || {}).hero || ''
    };
    sanitizeFinal(final, p.position !== 'pitcher');
    if (final.mvp) { p.trophies.push(`${yearNow} ${final.name} MVP`); p.totals.wsMvp = (p.totals.wsMvp || 0) + 1; }
  }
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

  const r = {
    year: yearNow, age: ageNow, levelLabel, levelKey: cfg.key, team: p.team, games: cfg.games,
    teamWins: team.wins, teamLosses: team.losses, playoff: team.playoff, champ, shareLabel: roleLabel(share), share,
    b, q, awards: awardNames, awardObjs: awards, growth: gr, prevOvr, newOvr: gr.after,
    camp: ctx.camp, eventText: ctx.eventText, eventOutcome: ctx.eventOutcome, clamp: ctx.clutchResult,
    injuryNote, reactions, summary: sum, ceremony, samsung, nationalNote, final, godSeason,
    needRoute: false, routeFallback: null, routeOutcome: null, fa: false, faOffers: null,
    posting: false, trade: false, tradeOffers: null, retirePrompt: false,
    ack: false, transition: null, transitionOutcome: null, feed: null, stub: false
  };

  // news & story triggers
  if (b && b.hr > 0 && !p.trophies.includes('첫 홈런')) { p.trophies.push('첫 홈런'); story(`${yearNow}년, 프로/아마추어 무대에서 첫 홈런을 때렸다.`); }
  if (awards.some(a => a.mega)) { story(`${yearNow}년, 만장일치 MVP를 수상했다!`); news(`👑 ${p.name}, 만장일치 MVP 수상!`, 'news'); }
  if (champ) news(`🏆 ${p.team}, ${compLabel(cfg.key)} 우승!`, 'news');

  // progression by phase
  p.age++; p.year++; p.training = 2;
  p.fatigue = clamp(p.fatigue - (two ? 14 : 20), 0, 100);
  p.condition = clamp(p.condition + rnd(5, 12), 20, 100);
  p.coachTrust = clamp(p.coachTrust + (perf > 0.6 ? rnd(1, 4) : rnd(-2, 2)), 5, 99);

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
function computeShare(p, cfg) {
  const diff = p.overall - cfg.par + (p.coachTrust - 50) * 0.12;
  let base;
  if (p.phase === 'school') base = clamp(0.50 + diff * 0.04, 0.25, 0.97);
  else if (p.phase === 'college') base = clamp(0.55 + diff * 0.04, 0.25, 0.97);
  else if (p.phase === 'indie' || p.phase === 'minor') base = clamp(0.58 + diff * 0.035, 0.25, 0.97);
  else base = clamp(0.55 + diff * 0.035, 0.08, 0.99);
  return clamp(base * (0.9 + Math.random() * 0.15), 0.05, 1);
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

/* Season start — the whole season (spring camp → mid-season event → clutch → finalize)
   simulates in one go; the UI then plays the kickru-style auto-progress screen. */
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
  const share = computeShare(p, cfg);
  state.ctx = {
    ...cfg, year: p.year, age: p.age, share, camp: null, eventId: null, eventText: null, eventOutcome: null,
    clutch: null, clutchResult: null, clutchMod: 0, injuryNote: ''
  };
  state.result = null;
  p.injuryNote = '';
  const camp = autoCampOption(p);
  if (camp) applyCampOpt(camp);
  const ev = chooseEvent(p, state.ctx, null, state.lastEventId ? [state.lastEventId] : []);
  if (ev) { state.lastEventId = ev.id; applyEventOpt(ev, autoEventOptIdx(p, ev)); }
  state.ctx.clutch = makeClutch(p);
  resolveClutchAuto(autoClutchIdx(p, state.ctx.clutch));
  finalizeSeason(); // → state.result, player advanced, pending = { kind: 'summary' }
  const r = state.result;
  const total = Math.max(1, cfg.games);
  state.pending = { kind: 'auto', cur: 0, total, ms: buildMilestones(r), t0: null };
  decisionOpen = false;
  save(); renderGame(); renderFlow();
  if (opts && opts.instant) skipAuto();
}
function autoStatusText(r, frac) {
  if (!r) return '시즌을 준비하고 있어요';
  const pro = r.levelKey === 'KBO' || r.levelKey === 'MLB';
  const isPit = r.q && !r.b;
  if (frac < 0.10) return '스프링캠프를 치르고 있어요';
  if (frac < 0.25) return isPit ? '선발 경쟁을 하고 있어요' : '주전 경쟁을 하고 있어요';
  if (frac < 0.52) return pro ? '전반기 순위 싸움 중이에요' : '대회 순위 싸움 중이에요';
  if (frac < 0.76) return pro ? '후반기 승부처에 돌입했어요' : '토너먼트 승부처에 돌입했어요';
  if (frac < 0.93) return (r.final || r.champ) ? (pro ? '가을야구를 치르고 있어요' : '결승 무대에 올랐어요') : '마지막 라운드를 치르고 있어요';
  if (r.final) return pro ? '파이널 시리즈를 치르고 있어요' : '파이널 라운드를 치르고 있어요';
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
  if (r.champ) add(0.985, `${compLabel(r.levelKey)} 우승!`);
  ms.sort((a, b) => a.at - b.at);
  return ms.slice(0, 4);
}
function clearAuto() { if (autoTimer) { clearInterval(autoTimer); clearTimeout(autoTimer); autoTimer = null; } }
function paintAuto(cur) {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto' || !state.result) return;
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
}
function tickAuto(elapsedMs) {
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') return null;
  const frac = clamp(Number(elapsedMs) / AUTO_MS, 0, 1);
  pd.cur = Math.round(frac * pd.total);
  paintAuto(pd.cur);
  return pd.cur;
}
function finishAuto() {
  clearAuto();
  if (!state || !state.pending || state.pending.kind !== 'auto') return;
  state.pending = { kind: 'summary' };
  save(); renderFlow();
}
function startAutoAnim() {
  clearAuto();
  const pd = state && state.pending;
  if (!pd || pd.kind !== 'auto') return;
  if (typeof setInterval !== 'function') return;
  if (pd.t0 == null) pd.t0 = Date.now();
  const started = pd.t0;
  autoTimer = setInterval(() => {
    const pdd = state && state.pending;
    if (!pdd || pdd.kind !== 'auto') { clearAuto(); return; }
    const frac = clamp((Date.now() - started) / AUTO_MS, 0, 1);
    pdd.cur = Math.round(frac * pdd.total);
    paintAuto(pdd.cur);
    if (frac >= 1) {
      clearAuto();
      if (typeof setTimeout === 'function') setTimeout(() => { if (state && state.pending && state.pending.kind === 'auto') finishAuto(); }, 380);
      else finishAuto();
    }
  }, 40);
}
function skipAuto() {
  clearAuto();
  if (!state || !state.pending || state.pending.kind !== 'auto') return;
  state.pending.cur = state.pending.total;
  paintAuto(state.pending.total);
  state.pending = { kind: 'summary' };
  save(); renderGame(); renderFlow();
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
    const meta = {
      kbo: ['🇰🇷', 'KBO 신인 드래프트', '국내 프로 입단에 도전합니다', '지명되면 퓨처스리그에서 프로 커리어를 시작해요.', () => resolveRoute('kbo')],
      mlb: ['🇺🇸', 'MLB 국제 계약', '해외 구단 테스트에 도전합니다', '성공하면 루키리그부터 메이저리그를 노려요.', () => resolveRoute('mlb')],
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
  if (state && state.pending && state.pending.kind === 'auto') html = autoHTML();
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
  try { el.scrollTop = 0; } catch (e) {}
  if (state.pending && state.pending.kind === 'auto') { paintAuto(state.pending.cur || 0); startAutoAnim(); }
  else clearAuto();
}
function autoHTML() {
  const pd = state.pending, r = state.result;
  return `<div class="flow-inner">
    <div class="auto-wrap">
      <div class="auto-label">${esc(String(r.year))} 시즌 · ${esc(r.team)}</div>
      <div class="auto-status" id="autoStatus">${esc(autoStatusText(r, 0))}</div>
      <div class="auto-track"><i class="auto-fill" id="autoFill"></i></div>
      <div class="auto-count" id="autoCount">0경기 / ${pd.total}경기</div>
      <div class="auto-ms" id="autoMs"></div>
    </div>
  </div>
  <div class="flow-foot"><div class="flow-foot-inner"><button class="skipping" data-action="skipAuto">건너뛰기</button></div></div>`;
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
          <div class="fbside">${emblem(r.team)}<b>${esc(r.team)}</b></div>
          <div class="fbmid"><div class="fbnum">WIN ${finMy} : ${finOpp}</div><div class="fbsub">${f.champ ? '우승' : '준우승'} · 7전 4선승제</div></div>
          <div class="fbside">${emblem(f.opp)}<b>${esc(f.opp)}</b></div>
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
  if (r.clamp) moments.push([`승부처 · ${r.clamp.place}`, `${r.clamp.highlight} — ${r.clamp.fx}`, r.clamp.tier === 3 ? '역사에 남을 한 방!' : '']);
  if (r.eventOutcome) moments.push([r.eventText || '시즌 중 사건', r.eventOutcome, '']);
  if (r.camp) moments.push(['스프링캠프', r.camp, '']);
  if (r.promoteNote) moments.push(['콜업', r.promoteNote, '']);
  if (r.injuryNote) moments.push(['부상', r.injuryNote, '']);
  if (r.nationalNote) moments.push(['국가대표', r.nationalNote, '']);
  if (r.ceremony) moments.push([r.champ ? `${compLabel(r.levelKey)} 우승` : '시상식', r.ceremony, '']);
  if (r.godSeason) moments.push(['신계 시즌', '역사에 남을 전설적인 한 해를 보냈다.', '신계 시즌 폭발']);
  const momentHTML = moments.slice(0, 6).map(([t, txt, tag]) =>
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
    <div class="savecard"><div><b>${esc(s.name)}</b><small>${esc(s.stage)} · ${esc(s.team || '')} · ${s.year} 시즌 · OVR ${s.ovr}</small></div>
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
  return seasonCfg(p).label;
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
  if (sub) sub.textContent = navKey === 'home' ? `${p.year} 시즌 · ${p.team}` : '';
  applyTheme(currentTheme());
}
function renderHomeTab() {
  const el = $('tab-home'); if (!el) return;
  const p = state.p, t = p.totals || {};
  const icon = avatarSVG(p.avatarIdx != null ? p.avatarIdx : p.name);
  const delta = Number(p.lastDeltaOvr || 0);
  const hasHist = p.hist && p.hist.length > 0;
  const dCls = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const dHtml = hasHist
    ? `<div class="pdelta ${dCls}">지난 시즌보다 ${delta > 0 ? '+' : ''}${delta}</div>`
    : `<div class="pdelta flat">첫 시즌을 앞두고 있어요</div>`;
  let stats3;
  if (p.position === 'pitcher') stats3 = [['출장', t.games], ['승', t.w], ['탈삼진', t.so]];
  else if (p.position === 'two') stats3 = [['경기', t.games], ['홈런', t.hr], ['탈삼진', t.so]];
  else stats3 = [['통산 경기', t.games], ['홈런', t.hr], ['타점', t.rbi]];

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
          <div class="pname"><span>${esc(p.name)}</span> · <span class="emb-inline">${esc(String(p.team || '?').trim().slice(0, 1))}</span> <span>${esc(p.team)}</span> · ${p.age}세</div>
          <div class="povr">종합 능력치 <b>${p.overall}</b></div>
          ${dHtml}
        </div>
      </div>
      <div class="pdiv"></div>
      <div class="pstats3">${stats3.map(([l, v]) => `<div><small>${esc(l)}</small><b>${Number(v) || 0}</b></div>`).join('')}</div>
    </div>
    <div class="card todocard">
      <h2>확인할 일</h2>
      ${items.map(it => `<button type="button" class="todoitem" data-action="${it.action}"><span class="ticon">${ICONS[it.icon] || ICONS.bars}</span><span class="tbody"><b>${esc(it.title)}${it.dot ? '<i class="dot"></i>' : ''}</b><small>${esc(it.sub)}</small></span><span class="chev">›</span></button>`).join('')}
    </div>
    <button type="button" class="rankcard" data-action="openStandings">
      <span class="emb-inline">🏆</span>
      <span class="rbody"><b>리그 순위</b><small>${p.year} · ${esc(leagueSub(p))}</small></span>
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
    <div class="kv"><span>잠재력</span><b>${p.potential}</b></div>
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
    ? clubEntries.map(([n, k]) => `<div class="clubbar"><div class="cbhead"><span>${esc(n)}</span><b>${k}시즌</b></div><div class="cbtrack"><i style="width:${Math.round(k / maxC * 100)}%"></i></div></div>`).join('')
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
  openSheet({ title: '리그 순위', desc: `${p.year} · ${leagueSub(p)}`, body, cancelText: '닫기', hideOk: true });
}
function openSettings() {
  if (!state) return;
  openSheet({
    title: '설정', desc: `${state.p.name} · ${state.p.year} 시즌 · v5.0`,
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
    if (p.league === 'KBO') return '57~60 (KBO 퓨처스리그 → 1군)';
    const th = [59, 64, 69, 74];
    return `${th[p.level] || 74} (${p.levelName || '마이너'} → 다음 레벨)`;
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
    camp: null, eventText: null, eventOutcome: null, clamp: null, injuryNote: '', reactions: [], summary: '', ceremony: '', samsung: false, nationalNote: null,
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
  const av = avatarSVG(p.avatarIdx != null ? p.avatarIdx : p.name);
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
    <p class="endingfootnote">BENCH TO THE MAJORS · BASEBALL CAREER · v5.0</p>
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
    if (k === 'result' || k === 'auto') st.pending = { kind: 'summary' };
    else if (k === 'summary') st.pending = { kind: 'summary' };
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

/* ================= signature pad modal (unified sheet) ================= */
function openSignModal(title, sub, cb) {
  sigCb = cb || null;
  openSheet({
    title, desc: sub,
    body: `<div class="sigwrap"><canvas id="sigpad" width="440" height="140"></canvas><div class="sigph" id="sigph">여기에 손가락으로 서명하거나 탭하세요</div></div>
      <div class="sheet-actions one"><button type="button" class="btn-cancel" data-action="sigclear">지우기</button></div>`,
    cancelText: '취소', okText: '서명하고 계약하기 ✍️',
    onOk: () => { const c = sigCb; sigCb = null; if (c) c(); },
    onCancel: () => { sigCb = null; }
  });
  const okBtn = document.querySelector('#modal [data-action="sheetOk"]');
  if (okBtn) okBtn.disabled = true;
  const cv = $('sigpad');
  if (!cv) return;
  const cx = cv.getContext('2d');
  if (!cx) return;
  cx.lineWidth = 3; cx.lineCap = 'round'; cx.strokeStyle = '#141b2a';
  let drawing = false;
  const enable = () => {
    const b = document.querySelector('#modal [data-action="sheetOk"]');
    if (b) b.disabled = false;
    const ph = $('sigph'); if (ph && ph.style) ph.style.display = 'none';
  };
  const pos = ev => { const r = cv.getBoundingClientRect(); const t = ev.touches ? ev.touches[0] : ev; return { x: (t.clientX - r.left) * (cv.width / r.width), y: (t.clientY - r.top) * (cv.height / r.height) }; };
  const dot = ev => { const q = pos(ev); cx.beginPath(); cx.arc(q.x, q.y, 3, 0, 7); cx.fillStyle = '#141b2a'; cx.fill(); enable(); };
  cv.onpointerdown = ev => { drawing = true; try { cv.setPointerCapture(ev.pointerId); } catch (e) {} dot(ev); };
  cv.onpointermove = ev => { if (!drawing) return; const q = pos(ev); cx.lineTo(q.x, q.y); cx.stroke(); enable(); };
  cv.onpointerup = () => { drawing = false; };
  cv.onpointerleave = () => { drawing = false; };
  cv.addEventListener('click', ev => { dot(ev); });
}
function clearSig() {
  const cv = $('sigpad');
  if (cv) { const cx = cv.getContext('2d'); if (cx) cx.clearRect(0, 0, cv.width, cv.height); }
  const b = document.querySelector('#modal [data-action="sheetOk"]'); if (b) b.disabled = true;
  const ph = $('sigph'); if (ph && ph.style) ph.style.display = '';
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
  if (action === 'sigconfirm') { runSheetOk(); return; }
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
  if (!cd || !e.target) return;
  const id = e.target.id;
  if (id === 'nationality') cd.nation = e.target.value;
  else if (id === 'role') cd.role = e.target.value;
  else if (id === 'styleSel') cd.style = e.target.value;
  else if (id === 'slotSelect') cd.slot = Number(e.target.value);
  else if (id === 'cdHeight') cd.height = Number(e.target.value);
  else if (id === 'cdWeight') cd.weight = Number(e.target.value);
  else if (id === 'startLeague') { cd.startLeague = e.target.value; const sl = START_LEAGUES.find(x => x.id === cd.startLeague) || START_LEAGUES[0]; cd.school = sl.school; renderCreate(); }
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
