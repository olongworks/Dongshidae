import {events, categories, nearby, dateLabel} from './events.js';
import {MIN_YEAR, MAX_YEAR, yearLabel, intervalLabel, yearIndex, indexYear, advanceYear, yearDistance, parseYearHash, eras, eraFor, readingPaths, timelineBounds, parallelEvents} from './learning.js';
import {JOURNAL_KEY, cleanJournal, updateJournal} from './journal.js';

const $ = selector => document.querySelector(selector);
const MIN = MIN_YEAR, MAX = MAX_YEAR, MAP_W = 1080, MAP_H = 480;
const INK = '#0d0d0d', SOFT = '#b8b7b1';
const state = {year: 1968, window: 15, category: 'all', selected: '19', playing: false, speed: 5, zoom: 1, x: 0, y: 0};

// 개인 기록은 브라우저 로컬에만 저장합니다.
let journal = [], journalStorageAvailable = true, journeyVisible = true, journalOpen = false;
try {
  journal = cleanJournal(JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'), new Set(events.map(e => e.id)));
} catch { journalStorageAvailable = false; }

// ---------- 공용 ----------
// 픽셀 아이콘 (12×12). 한 칸이 화면 1px에 맞도록 그려서 경계가 고르게 보입니다.
const sprites = {
  swords: ['##........##', '###......###', '.###....###.', '..###..###..', '...######...', '....####....', '....####....', '...######...', '..###..###..', '.##......##.', '##........##', '#..........#'],
  gear: ['.....##.....', '..#.####.#..', '.##########.', '..###..###..', '.###....###.', '####....####', '####....####', '.###....###.', '..###..###..', '.##########.', '..#.####.#..', '.....##.....'],
  virus: ['#....##....#', '.#...##...#.', '..#.####.#..', '...######...', '..###..###..', '#####..#####', '#####..#####', '..###..###..', '...######...', '..#.####.#..', '.#...##...#.', '#....##....#'],
  flag: ['.##.........', '.##########.', '.##########.', '.#########..', '.########...', '.#########..', '.##########.', '.##.........', '.##.........', '.##.........', '.##.........', '####........'],
  music: ['......#####.', '......#...#.', '......#...#.', '......#####.', '......#...#.', '......#...#.', '......#...#.', '...####.###.', '..#####.###.', '..#####.....', '...###......', '............'],
  film: ['############', '#.#......#.#', '############', '#.#......#.#', '#.#......#.#', '############', '#.#......#.#', '#.#......#.#', '############', '#.#......#.#', '#.#......#.#', '############'],
  art: ['....#####...', '..##.....##.', '.#.........#', '#..##..##..#', '#..##..##..#', '#..........#', '#..##......#', '#..##..###.#', '.#.....#..#.', '..##...#....', '....###.....', '............'],
  wave: ['............', '.###....###.', '#...#..#...#', '.....##.....', '............', '.###....###.', '#...#..#...#', '.....##.....', '............', '.###....###.', '#...#..#...#', '.....##.....'],
  volcano: ['...#....#...', '....#..#....', '..#..##..#..', '.....##.....', '....####....', '....#..#....', '...##..##...', '...#....#...', '..##....##..', '..#......#..', '.##......##.', '############'],
  quake: ['............', '.....#......', '.....#......', '....#.#.....', '....#.#..#..', '#..#...#.#.#', '.##....#.#.#', '........#...', '............', '............', '############', '............'],
  wheat: ['.....##.....', '....#..#....', '...#.##.#...', '....####....', '...#.##.#...', '....####....', '...#.##.#...', '....####....', '.....##.....', '.....##.....', '.....##.....', '.....##.....'],
  rocket: ['.....##.....', '....####....', '....#..#....', '....#..#....', '....####....', '....####....', '...######...', '..##.##.##..', '.##..##..##.', '.#...##...#.', '....#..#....', '...#....#...'],
  plane: ['.....##.....', '.....##.....', '.....##.....', '....####....', '.##########.', '############', '.....##.....', '.....##.....', '.....##.....', '....####....', '...######...', '............'],
  ship: ['.....#......', '.....##.....', '.....###....', '.....####...', '.....#####..', '.....######.', '.....#......', '.....#......', '############', '.##########.', '..########..', '...######...'],
  train: ['..########..', '.#........#.', '.#.##..##.#.', '.#.##..##.#.', '.#........#.', '.##########.', '.#.##..##.#.', '.##########.', '..#......#..', '.##......##.', '#..#....#..#', '.##......##.'],
  computer: ['############', '#..........#', '#.########.#', '#.#......#.#', '#.#......#.#', '#.########.#', '#..........#', '############', '.....##.....', '.....##.....', '...######...', '..########..'],
  book: ['............', '.####..####.', '#....##....#', '#.##.##.##.#', '#....##....#', '#.##.##.##.#', '#....##....#', '#.##.##.##.#', '#....##....#', '############', '.....##.....', '............'],
  flask: ['...######...', '....#..#....', '....#..#....', '....#..#....', '...#....#...', '..#......#..', '.#..####..#.', '#..######..#', '#.########.#', '#.########.#', '#..........#', '############'],
  atom: ['...######...', '.##########.', '############', '############', '.##########.', '....####....', '.....##.....', '.....##.....', '....####....', '...######...', '..########..', '############'],
  scroll: ['.##########.', '#.#........#', '.##########.', '..#.......#.', '..#.#####.#.', '..#.......#.', '..#.####..#.', '..#.......#.', '..#.#####.#.', '.##########.', '#.#........#', '.##########.'],
  crown: ['............', '#....##....#', '##..####..##', '###.####.###', '############', '############', '#.#.#..#.#.#', '############', '############', '............', '############', '............'],
  chart: ['#...........', '#.##........', '#.#.#.......', '#.#..#......', '#.....#.....', '#......#..#.', '#.......#.#.', '#........##.', '#.......###.', '#...........', '############', '............'],
  all: ['#####..#####', '#...#..#...#', '#...#..#...#', '#...#..#...#', '#####..#####', '............', '............', '#####..#####', '#...#..#...#', '#...#..#...#', '#...#..#...#', '#####..#####'],
};
for (const [name, rows] of Object.entries(sprites)) {
  if (rows.length !== 12 || rows.some(row => row.length !== 12)) console.warn('sprite size', name);
}
// 사건 제목에 맞는 아이콘을 고르고, 없으면 주제 기본 아이콘을 씁니다.
const iconRules = [
  ['rocket', /우주|위성|가가린|아폴로|스푸트니크|허블|정거장/],
  ['plane', /비행/],
  ['ship', /항해|항로|세계 일주|아메리카 도달|운하/],
  ['train', /철도/],
  ['computer', /ENIAC|웹|ARPANET|PC|프로세서|아이폰|알파고/],
  ['atom', /원자폭탄|원전/],
  ['flask', /DNA|게놈|복제양|X선|페니실린|백신|상대성|기적의 해|지동설|망원경|측우기/],
  ['book', /인쇄|직지|출판|기원》|프린키피아|훈민정음|반박문|성서/],
  ['wave', /해일|쓰나미|홍수|사이클론/],
  ['volcano', /화산/],
  ['quake', /지진/],
  ['wheat', /기근/],
  ['chart', /공황|금융위기|외환위기/],
  ['scroll', /조약|회의|선언|권리장전/],
  ['crown', /건국|막부|입성|반환|수립|독립$/],
];
const iconOf = e => {
  if (e.category === 'culture') return e.medium || 'art';
  const hit = iconRules.find(([, pattern]) => pattern.test(e.title))?.[0];
  // 감염병 사건은 '선언' 같은 단어보다 바이러스 아이콘을 우선합니다.
  if (e.category === 'pandemic' && (!hit || hit === 'scroll')) return 'virus';
  return hit ?? categories[e.category].icon;
};
const spritePaths = Object.fromEntries(Object.entries(sprites).map(([name, rows]) => [name,
  rows.flatMap((row, y) => [...row].map((v, x) => (v === '#' ? `M${x} ${y}h1v1h-1z` : ''))).join('')]));
const iconTemplates = new Map();
function pixel(name) {
  if (iconTemplates.has(name)) return iconTemplates.get(name).cloneNode(true);
  const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgEl.setAttribute('class', 'glyph');
  svgEl.setAttribute('viewBox', '0 0 12 12');
  svgEl.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', spritePaths[name]);
  svgEl.append(path);
  return svgEl;
}
function node(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text !== undefined) n.textContent = text;
  return n;
}
const glyph = pixel;
const glyphOf = e => pixel(iconOf(e));
const project = (lon, lat) => [(lon + 180) / 360 * MAP_W, (85 - lat) / 145 * MAP_H];
const activeIn = (e, year) => e.start <= year && e.end >= year;
const byStart = (a, b) => a.start - b.start || a.end - b.end;
const inCategory = e => state.category === 'all' || e.category === state.category;
// 기존 기록의 당시 국가·지역 표기를 사용합니다. 현대 국가로 추정 변환하지 않습니다.
const regionOf = e => e.place.split(' · ')[0];
const shortPlace = e => e.place.split(' · ').at(-1).replace(/^대표 지점 /, '');
function relation(e) {
  if (activeIn(e, state.year)) return e.approximate ? '이 무렵 · 약년' : e.start === e.end ? '이 해' : '진행 중';
  return e.start > state.year ? `${yearDistance(e.start, state.year)}년 뒤` : `${yearDistance(state.year, e.end)}년 전`;
}
const filtered = () => nearby(state.year, state.window, state.category).sort(byStart);

// ---------- 시대별 길잡이와 주제별 읽기 ----------
const eventsByTitle = new Map(events.map(e => [e.title, e]));
let focusedTimeline = false, timelineKey = '', tourIndex = 0, tourStep = 0;
function renderTour() {
  const path = readingPaths[tourIndex];
  const selectedIndex = path.titles.findIndex(title => eventsByTitle.get(title)?.id === state.selected);
  if (selectedIndex >= 0) tourStep = selectedIndex;
  $('#tour-status').textContent = selectedIndex >= 0 ? `${path.title} · ${tourStep + 1} / ${path.titles.length} 장면` : `${path.title} · ${path.titles.length}개 장면`;
  $('#tour-prev').disabled = tourStep === 0;
  $('#tour-next').disabled = tourStep === path.titles.length - 1;
  const list = $('#tour-steps'); list.replaceChildren();
  path.titles.forEach((title, i) => {
    const e = eventsByTitle.get(title), li = node('li'), b = node('button');
    b.append(node('span', 'tour-number mono', String(i + 1).padStart(2,'0')), node('span', '', title), node('small', '', dateLabel(e)));
    if (selectedIndex === i) b.setAttribute('aria-current', 'step');
    b.onclick = () => { tourStep = i; openLearningEvent(e); };
    li.append(b); list.append(li);
  });
}
readingPaths.forEach((path, i) => { const option = node('option', '', path.title); option.value = i; $('#tour-select').append(option); });
$('#tour-select').onchange = e => { tourIndex = Number(e.target.value); tourStep = 0; renderTour(); };
$('#tour-start').onclick = () => { tourStep = 0; openLearningEvent(eventsByTitle.get(readingPaths[tourIndex].titles[0])); };
function stepTour(offset) {
  tourStep = Math.max(0, Math.min(readingPaths[tourIndex].titles.length - 1, tourStep + offset));
  openLearningEvent(eventsByTitle.get(readingPaths[tourIndex].titles[tourStep]));
}
$('#tour-prev').onclick = () => stepTour(-1);
$('#tour-next').onclick = () => stepTour(1);
$('#timeline-focus').onclick = () => { focusedTimeline = !focusedTimeline; drawDensity(); };
function renderTimelineScale() {
  const [start,end] = timelineBounds(state.year,focusedTimeline);
  const first = yearIndex(start), last = yearIndex(end), key = `${first}:${last}`;
  $('#timeline-focus').setAttribute('aria-pressed', String(focusedTimeline));
  $('#timeline-focus').textContent = focusedTimeline ? '전체 역사로 돌아가기' : '현재 시대 확대';
  $('#timeline-scope-label').textContent = `${focusedTimeline ? '시대 확대' : '전체 역사'} · ${intervalLabel(start,end)}`;
  const range = $('#year'); range.min = first; range.max = last; range.value = yearIndex(state.year);
  if (timelineKey !== key) {
    timelineKey = key;
    const ticks = $('#timeline-ticks'); ticks.replaceChildren();
    const values = [first, ...[.25,.5,.75].map(t=>Math.round(first+(last-first)*t)), last];
    for (const value of [...new Set(values)]) {
      const y = indexYear(value), tick = node('span', '', y < 0 ? `BC ${-y}` : `AD ${y}`);
      tick.style.left = `${(value-first)/(last-first)*100}%`; ticks.append(tick);
    }
  }
  return [first,last];
}
function openLearningEvent(e) {
  state.category = 'all';
  jumpTo(e);
}
for (const era of eras) {
  const b = node('button', 'cell', era.title);
  b.dataset.era = era.id;
  b.onclick = () => {
    stop(); state.category = 'all'; state.window = era.window;
    $('#window').value = era.window;
    state.year = era.focus; render();
  };
  $('#era-nav').append(b);
}
function renderEraGuide() {
  renderTour();
  const era = eraFor(state.year);
  $('#era-title').textContent = era.title;
  $('#era-dates').textContent = intervalLabel(era.start, era.end);
  $('#era-summary').textContent = era.summary;
  $('#era-question').textContent = era.question;
  const links = $('#era-anchors'); links.replaceChildren();
  for (const title of era.anchors) {
    const e = eventsByTitle.get(title);
    if (!e) continue;
    const b = node('button', '', title); b.onclick = () => openLearningEvent(e); links.append(b);
  }
  document.querySelectorAll('[data-era]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.era === era.id)));
}
function learningContext(selected) {
  const currentPath = readingPaths[tourIndex];
  const path = currentPath.titles.includes(selected.title) ? currentPath : readingPaths.find(p => p.titles.includes(selected.title));
  if (!path) return null;
  const index = path.titles.indexOf(selected.title);
  const box = node('section', 'same-time learning-context');
  box.append(node('h3', '', `함께 읽기 · ${path.title}`));
  for (const [label, title] of [['앞선 장면', path.titles[index - 1]], ['이후 장면', path.titles[index + 1]]]) {
    const e = eventsByTitle.get(title); if (!e) continue;
    const b = node('button');
    b.append(glyphOf(e), node('span', '', `${label} · ${e.title}`), node('small', '', dateLabel(e)));
    b.onclick = () => openLearningEvent(e); box.append(b);
  }
  return box;
}

// ---------- 메모를 남긴 순서로 보는 나의 탐색 ----------
function saveNote(id, note) {
  journal = updateJournal(journal, id, note);
  try {
    localStorage.setItem(JOURNAL_KEY, JSON.stringify(journal));
    journalStorageAvailable = true;
  } catch { journalStorageAvailable = false; }
  render();
  $('#journal-status').textContent = journalStorageAvailable
    ? (note.trim() ? '메모를 저장했습니다.' : '메모를 삭제했습니다.')
    : '브라우저에 저장하지 못했습니다. 현재 화면에서는 유지되지만 새로고침하면 사라질 수 있습니다.';
  $('#event-note')?.focus({preventScroll: true});
}
function noteForm(e) {
  const saved = journal.find(item => item.id === e.id);
  const form = node('form', 'journal-form');
  const label = node('label', '', saved ? '✓ 기록한 사건 · 나의 한 줄' : '나의 한 줄');
  label.setAttribute('for', 'event-note');
  const input = node('input');
  input.id = 'event-note'; input.type = 'text'; input.maxLength = 280;
  input.value = saved?.note || '';
  input.placeholder = '이 사건에 얽힌 기억이나 새롭게 배운 점';
  input.setAttribute('aria-describedby', 'note-help');
  const help = node('small', '', '최대 280자 · 이 브라우저에 저장');
  help.id = 'note-help';
  const actions = node('div', 'journal-actions');
  const save = node('button', '', saved ? '메모 수정' : '메모 남기기');
  save.type = 'submit';
  save.disabled = !input.value.trim();
  input.oninput = () => { save.disabled = !input.value.trim(); };
  actions.append(save);
  if (saved) {
    const remove = node('button', '', '메모 삭제'); remove.type = 'button';
    remove.onclick = () => saveNote(e.id, ''); actions.append(remove);
  }
  form.onsubmit = event => { event.preventDefault(); if (input.value.trim()) saveNote(e.id, input.value); };
  form.append(label, input, help, actions);
  return form;
}
function renderJournal() {
  $('#journey-count').textContent = `${journal.length}개 기록`;
  const button = $('#journey-toggle');
  button.textContent = journeyVisible ? '경로 숨기기' : '경로 보기';
  button.setAttribute('aria-pressed', String(journeyVisible));
  const list = $('#journey-list'); list.replaceChildren();
  for (const entry of journal) {
    const e = events.find(e => e.id === entry.id);
    const li = node('li');
    const button = node('button', '', `${e.title} · ${dateLabel(e)} · ${regionOf(e)}`);
    button.onclick = () => { state.category = 'all'; jumpTo(e); };
    li.append(button, node('p', '', entry.note)); list.append(li);
  }
  if (!journal.length) {
    const empty = node('li', 'journey-empty', '아직 남긴 메모가 없습니다.');
    empty.style.listStyle = 'none'; list.append(empty);
  }
  $('#journal-status').textContent = journalStorageAvailable ? '메모는 이 브라우저에 저장됩니다.' : '저장 공간에 접근할 수 없습니다. 현재 기록은 새로고침하면 사라질 수 있습니다.';
}
function renderJourneyMap() {
  const layer = $('#journey-map'); layer.replaceChildren();
  layer.hidden = !journalOpen || !journeyVisible;
  if (!journalOpen || !journeyVisible || !journal.length) return;
  const vw = viewport.clientWidth, vh = viewport.clientHeight;
  if (!vw || !vh) return;
  layer.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
  const {w, h} = view(), counts = new Map();
  const points = journal.map(entry => {
    const e = events.find(e => e.id === entry.id), [mx, my] = project(e.lon, e.lat);
    const x = (mx - state.x) / w * vw, y = (my - state.y) / h * vh;
    const key = `${Math.round(x / 20)},${Math.round(y / 20)}`;
    const n = counts.get(key) || 0; counts.set(key, n + 1);
    // 같은 도시의 여러 기록도 번호를 구분할 수 있게 펼칩니다.
    const angle = -Math.PI / 4 + (n % 8) * Math.PI / 4, radius = 25 + Math.floor(n / 8) * 24;
    return {x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius, originX: x, originY: y};
  });
  if (points.length > 1) layer.append(svgNode('path', {class: 'journey-line', d: points.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')}));
  points.forEach((p, i) => {
    if (p.x < -14 || p.y < -14 || p.x > vw + 14 || p.y > vh + 14) return;
    layer.append(svgNode('line', {class: 'journey-line', x1: p.originX, y1: p.originY, x2: p.x, y2: p.y}));
    layer.append(svgNode('circle', {class: 'journey-point', cx: p.x, cy: p.y, r: 12}));
    const number = svgNode('text', {class: 'journey-number', x: p.x, y: p.y}); number.textContent = i + 1; layer.append(number);
  });
}
$('#open-journal').onclick = () => {
  journalOpen = !journalOpen;
  $('#journey-panel').hidden = !journalOpen;
  document.body.classList.toggle('journal-open', journalOpen);
  $('#open-journal').setAttribute('aria-expanded', String(journalOpen));
  $('#open-journal').textContent = journalOpen ? '내 기록 닫기' : '내 기록';
  renderJournal();
  renderJourneyMap();
};
$('#journey-toggle').onclick = () => { journeyVisible = !journeyVisible; renderJournal(); renderJourneyMap(); };

// ---------- 주제 칸 + 범례 ----------
const chipCounts = {};
for (const key of ['all', ...Object.keys(categories)]) {
  const button = node('button');
  button.dataset.category = key;
  const count = node('span', 'count', '0');
  chipCounts[key] = count;
  button.append(glyph(key === 'all' ? 'all' : categories[key].icon), document.createTextNode(key === 'all' ? '전체' : categories[key].name), count);
  button.onclick = () => { state.category = key; render(); };
  $('.filters').append(button);
}
for (const c of Object.values(categories)) {
  const item = node('span');
  item.append(glyph(c.icon), document.createTextNode(c.name));
  $('.legend').append(item);
}

// ---------- 지도 (SVG 벡터: 확대해도 깨지지 않음) ----------
// 확대·이동은 SVG viewBox 자체를 바꿔서, 해안선과 점이 매번 새로 그려지게 합니다.
const SVG = 'http://www.w3.org/2000/svg';
const viewport = $('#viewport'), tooltip = $('#tooltip'), svg = $('#map');
const layers = {grid: $('#map-grid'), coast: $('#map-coast'), names: $('#map-names')};
// 점은 화면 해상도에 맞춰 캔버스에 다시 그립니다(확대해도 또렷). 해안선 모양으로 잘라내서 실루엣 밖으로 나가지 않습니다.
const dotsCanvas = $('#dots'), dctx = dotsCanvas.getContext('2d');
const MASK = 2;                        // 육지 판정용 마스크 해상도 (지도 단위의 2배)
const LEVELS = [{step: 3}, {step: 1.5}]; // 기본 점 간격, 확대했을 때 더 촘촘한 간격
let landMask = null, landPath = null;
let currentList = [];
let heatKey = '';

function svgNode(tag, attrs) {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

async function loadLand() {
  try {
    const response = await fetch('/land.json');
    if (!response.ok) throw new Error('map');
    const geo = await response.json();
    let stroke = '', fill = '';
    for (const feature of geo.features) {
      const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
      for (const polygon of polygons) {
        for (const ring of polygon) {
          // 날짜변경선(±180°)을 따라가는 선과 지도 아래로 벗어난 남극 테두리는 선으로 그리지 않습니다.
          let pen = false;
          ring.forEach(([lon, lat], i) => {
            const [x, y] = project(lon, lat);
            const prev = ring[i - 1];
            const seam = !prev || Math.abs(lon - prev[0]) > 180 || (Math.abs(lon) >= 179.9 && Math.abs(prev[0]) >= 179.9) || (lat < -62 && prev[1] < -62);
            stroke += `${seam || !pen ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`;
            fill += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
            pen = true;
          });
          fill += 'Z';
        }
      }
    }
    layers.coast.replaceChildren(svgNode('path', {d: stroke}));
    landPath = new Path2D(fill);
    // 육지 마스크 (점이 놓일 자리 판정용)
    const mask = document.createElement('canvas');
    mask.width = MAP_W * MASK; mask.height = MAP_H * MASK;
    const m = mask.getContext('2d', {willReadFrequently: true});
    m.scale(MASK, MASK);
    m.fillStyle = '#fff';
    m.fill(landPath, 'evenodd');
    landMask = m.getImageData(0, 0, mask.width, mask.height).data;
    for (const level of LEVELS) {
      const xs = [], ys = [];
      for (let y = level.step / 2; y < MAP_H; y += level.step) {
        for (let x = level.step / 2; x < MAP_W; x += level.step) {
          if (landMask[(Math.floor(y * MASK) * MAP_W * MASK + Math.floor(x * MASK)) * 4 + 3] > 127) { xs.push(x); ys.push(y); }
        }
      }
      level.xs = Float32Array.from(xs); level.ys = Float32Array.from(ys); level.heat = new Float32Array(xs.length); level.key = '';
    }
    for (let lon = -150; lon <= 180; lon += 30) { const [x] = project(lon, 0); layers.grid.append(svgNode('line', {x1: x, y1: 0, x2: x, y2: MAP_H})); }
    for (let lat = -30; lat <= 60; lat += 30) { const [, y] = project(0, lat); layers.grid.append(svgNode('line', {x1: 0, y1: y, x2: MAP_W, y2: y})); }
    for (const [name, lon, lat] of [['NORTH AMERICA', -105, 58], ['SOUTH AMERICA', -62, -28], ['EUROPE', 22, 67], ['AFRICA', 22, -4], ['ASIA', 95, 62], ['OCEANIA', 135, -44]]) {
      const [x, y] = project(lon, lat);
      const t = svgNode('text', {x, y, 'text-anchor': 'middle'});
      t.textContent = name;
      layers.names.append(t);
    }
    drawMap(currentList);
  } catch (error) {
    console.error(error);
    $('#map-caption').textContent = '지형 데이터를 불러오지 못했습니다';
  }
}

// 할프톤 농도: 사건이 모인 곳일수록 진합니다. 연도·주제가 바뀔 때만 다시 계산합니다.
function drawMap(list) {
  currentList = list;
  heatKey = list.map(e => e.id + ':' + Number(activeIn(e, state.year))).join(',');
  paintDots();
}
function heatFor(level) {
  if (level.key === heatKey) return level.heat;
  const points = currentList.map(e => [...project(e.lon, e.lat), activeIn(e, state.year) ? 1 : .55]);
  const sigma2 = 2 * 42 * 42;
  for (let i = 0; i < level.xs.length; i++) {
    let heat = 0;
    const x = level.xs[i], y = level.ys[i];
    for (const [px, py, weight] of points) {
      const d2 = (px - x) ** 2 + (py - y) ** 2;
      if (d2 < 30000) heat += weight * Math.exp(-d2 / sigma2);
    }
    level.heat[i] = Math.min(1, heat);
  }
  level.key = heatKey;
  return level.heat;
}

// 정렬된 점 행에서 필요한 구간만 찾습니다.
function lowerRow(ys, y) {
  let lo = 0, hi = ys.length;
  while (lo < hi) { const mid = (lo + hi) >>> 1; if (ys[mid] < y) lo = mid + 1; else hi = mid; }
  return lo;
}
// 점 크기/농도는 유지하고 커서 주변 위치만 최대 약 4px 굴절시킵니다.
function refractDot(x, y, hover) {
  const dx = x - hover.x, dy = y - hover.y;
  const d = Math.hypot(dx, dy);
  if (d >= hover.r) return [x, y];
  const bend = .45 * (1 - d / hover.r) ** 2;
  return [x + dx * bend, y + dy * bend];
}
// region 안의 점만 다시 그려 전체 지도를 매 프레임 재계산하지 않습니다.
function drawDots(c, dpr, vx, vy, viewW, cw, ch, hover = null, region = null) {
  if (!landPath) return;
  const s = cw / viewW;
  const level = LEVELS[0].step * s > 7 ? LEVELS[1] : LEVELS[0];
  const heat = heatFor(level);
  const spacing = level.step * s;
  const maxR = spacing * .44;
  c.save();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (region) { c.beginPath(); c.rect(region[0], region[1], region[2] - region[0], region[3] - region[1]); c.clip(); }
  c.setTransform(dpr * s, 0, 0, dpr * s, -vx * dpr * s, -vy * dpr * s);
  c.clip(landPath, 'evenodd');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const [x0, y0, x1, y1] = region ?? [-4, -4, cw + 4, ch + 4];
  const rings = new Path2D(), bands = Array.from({length: 8}, () => new Path2D());
  const ringR = Math.min(.95, spacing * .28);
  const first = lowerRow(level.ys, vy + (y0 - 6) / s);
  const end = lowerRow(level.ys, vy + (y1 + 6) / s);
  for (let i = first; i < end; i++) {
    let x = (level.xs[i] - vx) * s;
    if (x < x0 - 6 || x > x1 + 6) continue;
    let y = (level.ys[i] - vy) * s;
    if (y < y0 - 6 || y > y1 + 6) continue;
    const h = heat[i];
    if (hover) [x, y] = refractDot(x, y, hover);
    if (h < .12) { rings.moveTo(x + ringR, y); rings.arc(x, y, ringR, 0, Math.PI * 2); continue; }
    const b = Math.min(7, Math.floor(h * 8));
    const r = Math.min(maxR, .55 + h * 1.5);
    bands[b].moveTo(x + r, y);
    bands[b].arc(x, y, r, 0, Math.PI * 2);
  }
  c.lineWidth = .55;
  c.strokeStyle = 'rgba(13,13,13,.32)';
  c.stroke(rings);
  bands.forEach((p, b) => { c.fillStyle = `rgba(13,13,13,${(.5 + (b + 1) / 8 * .5).toFixed(2)})`; c.fill(p); });
  c.restore();
}
// 정적 지도는 캐시하고, 포인터가 움직일 때 작은 사각형만 복원/갱신합니다.
const dotsBase = document.createElement('canvas'), baseCtx = dotsBase.getContext('2d');
let dotsMetrics = null, pointerAt = null, pointerFrame = 0, dirtyDots = null;
function paintDots() {
  if (!landPath) return;
  const cw = viewport.clientWidth, ch = viewport.clientHeight;
  if (!cw || !ch) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const viewW = MAP_W / state.zoom;
  const key = [cw, ch, dpr, state.x, state.y, viewW, heatKey].join('|');
  if (dotsMetrics?.key !== key) {
    dotsBase.width = dotsCanvas.width = Math.round(cw * dpr);
    dotsBase.height = dotsCanvas.height = Math.round(ch * dpr);
    drawDots(baseCtx, dpr, state.x, state.y, viewW, cw, ch);
    dotsMetrics = {key, cw, ch, dpr, vx: state.x, vy: state.y, viewW};
  }
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  dctx.clearRect(0, 0, dotsCanvas.width, dotsCanvas.height);
  dctx.drawImage(dotsBase, 0, 0);
  dirtyDots = null;
  queuePointer();
}
function queuePointer() {
  if (!pointerFrame && (pointerAt || dirtyDots)) pointerFrame = requestAnimationFrame(paintPointer);
}
function paintPointer() {
  pointerFrame = 0;
  if (!dotsMetrics) return;
  const {cw, ch, dpr, vx, vy, viewW} = dotsMetrics;
  dctx.setTransform(1, 0, 0, 1, 0, 0);
  if (dirtyDots) {
    const [x, y, w, h] = dirtyDots;
    dctx.clearRect(x, y, w, h);
    dctx.drawImage(dotsBase, x, y, w, h, x, y, w, h);
    dirtyDots = null;
  }
  if (!pointerAt) return;
  const hover = {...pointerAt, r: 60};
  const x = Math.max(0, Math.floor((hover.x - 66) * dpr));
  const y = Math.max(0, Math.floor((hover.y - 66) * dpr));
  const right = Math.min(dotsCanvas.width, Math.ceil((hover.x + 66) * dpr));
  const bottom = Math.min(dotsCanvas.height, Math.ceil((hover.y + 66) * dpr));
  if (right <= x || bottom <= y) return;
  dirtyDots = [x, y, right - x, bottom - y];
  dctx.clearRect(...dirtyDots);
  drawDots(dctx, dpr, vx, vy, viewW, cw, ch, hover, [x / dpr, y / dpr, right / dpr, bottom / dpr]);
}
function clearPointer() { pointerAt = null; queuePointer(); }
viewport.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons || document.hidden) { clearPointer(); return; }
  const box = viewport.getBoundingClientRect();
  pointerAt = {x: e.clientX - box.left, y: e.clientY - box.top};
  queuePointer();
});
viewport.addEventListener('pointerleave', clearPointer);
viewport.addEventListener('pointerdown', clearPointer);
viewport.addEventListener('pointercancel', clearPointer);
window.addEventListener('blur', clearPointer);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearPointer(); });

// 화면 좌표 ↔ 지도 좌표
const view = () => ({w: MAP_W / state.zoom, h: MAP_H / state.zoom});
function clampView() {
  const {w, h} = view();
  state.x = Math.max(0, Math.min(MAP_W - w, state.x));
  state.y = Math.max(0, Math.min(MAP_H - h, state.y));
}
let frame = 0;
function transform() {
  clampView();
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const {w, h} = view();
    svg.setAttribute('viewBox', `${state.x} ${state.y} ${w} ${h}`);
    $('#zoom-reset').textContent = `${Math.round(state.zoom * 10) / 10}×`;
    $('#zoom-out').disabled = state.zoom <= 1;
    $('#zoom-in').disabled = state.zoom >= MAX_ZOOM;
    tooltip.hidden = true;
    paintDots();
    renderMarkers(currentList);
  });
}
const MAX_ZOOM = 8;
function zoomAt(next, sx, sy) {
  next = Math.max(1, Math.min(MAX_ZOOM, next));
  const {w, h} = view();
  const mx = state.x + sx / viewport.clientWidth * w, my = state.y + sy / viewport.clientHeight * h;
  state.zoom = next;
  const v = view();
  state.x = mx - sx / viewport.clientWidth * v.w;
  state.y = my - sy / viewport.clientHeight * v.h;
  transform();
}
$('#zoom-in').onclick = () => zoomAt(state.zoom * 1.6, viewport.clientWidth / 2, viewport.clientHeight / 2);
$('#zoom-out').onclick = () => zoomAt(state.zoom / 1.6, viewport.clientWidth / 2, viewport.clientHeight / 2);
$('#zoom-reset').onclick = () => { state.zoom = 1; state.x = state.y = 0; transform(); };
viewport.addEventListener('wheel', e => {
  e.preventDefault();
  const box = viewport.getBoundingClientRect();
  zoomAt(state.zoom * Math.exp(-e.deltaY * .0022), e.clientX - box.left, e.clientY - box.top);
}, {passive: false});
let drag;
viewport.addEventListener('pointerdown', e => {
  if (e.target.closest('button')) return;
  drag = {x: e.clientX, y: e.clientY, panX: state.x, panY: state.y};
  viewport.setPointerCapture(e.pointerId);
  viewport.classList.add('dragging');
});
viewport.addEventListener('pointermove', e => {
  if (!drag) return;
  const {w, h} = view();
  state.x = drag.panX - (e.clientX - drag.x) / viewport.clientWidth * w;
  state.y = drag.panY - (e.clientY - drag.y) / viewport.clientHeight * h;
  transform();
});
const endDrag = () => { drag = null; viewport.classList.remove('dragging'); };
viewport.addEventListener('pointerup', endDrag);
viewport.addEventListener('pointercancel', endDrag);

// ---------- 마커: 겹치면 묶음, 확대하면 풀려서 라벨이 붙습니다 ----------
const CLUSTER_PX = 18;
const textWidth = text => [...text].reduce((sum, ch) => sum + (/[ㄱ-힝]/.test(ch) ? 10.5 : 6.4), 0) + 12;
function renderMarkers(list) {
  const layer = $('#markers');
  const vw = viewport.clientWidth, vh = viewport.clientHeight;
  const fragment = document.createDocumentFragment();
  const {w, h} = view();
  const placed = list
    .map(e => {
      const [x, y] = project(e.lon, e.lat);
      return {e, pos: [Math.round((x - state.x) / w * vw), Math.round((y - state.y) / h * vh)]};
    })
    .filter(({pos: [x, y]}) => x > -20 && y > -20 && x < vw + 20 && y < vh + 20);
  // 선택한 사건과 진행 중인 사건이 묶음의 대표가 되도록 먼저 놓습니다.
  const rank = ({e}) => (e.id === state.selected ? 0 : activeIn(e, state.year) ? 1 : 2);
  placed.sort((a, b) => rank(a) - rank(b));
  const clusters = [];
  for (const item of placed) {
    // 선택한 사건은 묶지 않고 항상 따로 보여줍니다.
    const hit = item.e.id !== state.selected && clusters.find(c => !c.fixed && Math.hypot(c.x - item.pos[0], c.y - item.pos[1]) < CLUSTER_PX);
    if (hit) hit.items.push(item); else clusters.push({x: item.pos[0], y: item.pos[1], items: [item], fixed: item.e.id === state.selected});
  }
  const atMax = state.zoom >= MAX_ZOOM - .01;
  const labels = [];
  const pendingLabels = [];
  const labelFits = box => box.left >= 2 && box.right <= vw - 2 && box.top >= 2 && box.bottom <= vh - 2 && !labels.some(b => b.left < box.right && box.left < b.right && b.top < box.bottom && box.top < b.bottom);

  for (const cluster of clusters) {
    // 같은 도시처럼 좌표가 거의 같아 확대해도 안 풀리는 묶음은 2.5배부터, 그 밖은 최대 확대에서 부채꼴로 펼칩니다.
    const coords = cluster.items.map(({e}) => project(e.lon, e.lat));
    const samePlace = coords.every(([x, y]) => Math.hypot(x - coords[0][0], y - coords[0][1]) < 2);
    if (cluster.items.length > 1 && (atMax || (samePlace && state.zoom >= 2.5))) {
      cluster.items.forEach((item, i) => {
        const angle = i / cluster.items.length * Math.PI * 2;
        const radius = 12 + cluster.items.length * 3;
        item.pos = [Math.round(cluster.x + Math.cos(angle) * radius), Math.round(cluster.y + Math.sin(angle) * radius)];
        clusters.push({x: item.pos[0], y: item.pos[1], items: [item], spread: true});
      });
      continue;
    }
    if (cluster.items.length > 1) {
      const b = node('button', 'cluster mono', String(cluster.items.length));
      const hasSelected = cluster.items.some(({e}) => e.id === state.selected);
      b.classList.toggle('selected', hasSelected);
      b.style.left = `${cluster.x}px`;
      b.style.top = `${cluster.y}px`;
      b.setAttribute('aria-label', `사건 ${cluster.items.length}개: ${cluster.items.map(({e}) => e.title).join(', ')} — 눌러서 확대`);
      b.onclick = () => zoomAt(Math.max(state.zoom * 2.2, 2.5), cluster.x, cluster.y);
      b.onpointerenter = () => showClusterTip(cluster);
      b.onpointerleave = () => { tooltip.hidden = true; };
      fragment.append(b);
      labels.push({left: cluster.x - 13, right: cluster.x + 13, top: cluster.y - 13, bottom: cluster.y + 13});
      continue;
    }
    const {e} = cluster.items[0];
    const [x, y] = [cluster.x, cluster.y];
    const marker = node('button', 'marker');
    marker.classList.toggle('recorded', journal.some(item => item.id === e.id));
    if (e.id === state.selected) {
      const crosshair = node('span', 'selection-crosshair');
      crosshair.setAttribute('aria-hidden', 'true');
      crosshair.style.left = `${x}px`; crosshair.style.top = `${y}px`;
      fragment.append(crosshair);
    }
    marker.classList.toggle('faded', !activeIn(e, state.year) && e.id !== state.selected);
    marker.style.left = `${x}px`;
    marker.style.top = `${y}px`;
    marker.setAttribute('aria-label', `${e.title} · ${dateLabel(e)} · ${e.place}`);
    marker.setAttribute('aria-pressed', String(e.id === state.selected));
    marker.append(glyphOf(e));
    marker.onclick = () => choose(e.id);
    marker.onpointerenter = () => showTip(x, y, e);
    marker.onpointerleave = () => { tooltip.hidden = true; };
    fragment.append(marker);
    labels.push({left: x - 13, right: x + 13, top: y - 13, bottom: y + 13});
    pendingLabels.push({e, x, y});
  }
  // 라벨: 마커 자리를 피해서, 선택한 사건은 항상, 나머지는 확대했을 때 자리가 있으면 붙입니다.
  pendingLabels.sort((a, b) => Number(b.e.id === state.selected) - Number(a.e.id === state.selected) || Number(activeIn(b.e, state.year)) - Number(activeIn(a.e, state.year)));
  for (const {e, x, y} of pendingLabels) {
    const selected = e.id === state.selected;
    if (!selected && state.zoom < 1.8) continue;
    const text = `${dateLabel(e)}  ${e.title}`;
    const region = regionOf(e);
    const width = Math.min(vw - 8, Math.max(textWidth(text), textWidth(region)));
    const offset = selected ? 34 : 15;
    let box = {left: Math.round(x + offset), right: Math.round(x + offset + width), top: y - 21, bottom: y + 21};
    if (!labelFits(box)) box = {left: Math.round(x - offset - width), right: Math.round(x - offset), top: y - 21, bottom: y + 21};
    if (!labelFits(box) && !selected) continue;
    if (selected) {
      const left = Math.max(4, Math.min(vw - width - 4, box.left));
      const top = Math.max(2, Math.min(vh - 44, box.top));
      box = {left, right: left + width, top, bottom: top + 42};
      // 선택 마커와 라벨만 연결하며, 프레임 반복 없이 카메라/선택 변경 때 갱신합니다.
      const edge = box.left > x ? box.left : box.right < x ? box.right : x;
      if (Math.abs(edge - x) > 13) {
        const from = x + Math.sign(edge - x) * 13;
        const dy = (box.top + box.bottom) / 2 - y;
        const link = node('span', 'selection-link');
        link.setAttribute('aria-hidden', 'true');
        link.style.left = `${from}px`; link.style.top = `${y}px`;
        link.style.width = `${Math.hypot(edge - from, dy)}px`;
        link.style.transform = `rotate(${Math.atan2(dy, edge - from)}rad)`;
        fragment.append(link);
      }
    }
    labels.push(box);
    const label = node('button', `map-label mono${selected ? ' selected' : ''}${activeIn(e, state.year) ? ' active' : ''}`);
    label.append(node('span', 'map-region', region), node('span', 'map-event', text));
    label.setAttribute('aria-label', `${e.place} · ${text}`);
    label.style.width = `${width}px`;
    label.style.left = `${box.left}px`;
    label.style.top = `${(box.top + box.bottom) / 2}px`;
    label.onclick = () => choose(e.id);
    fragment.append(label);
  }
  layer.replaceChildren(fragment);
  renderJourneyMap();
  const inView = placed.length;
  $('#map-caption').textContent = `${yearLabel(state.year)} ${state.window ? `±${state.window}` : ''} / ${list.length}건${state.zoom > 1 ? ` · 화면 안 ${inView}건` : ''}`;
}
function showTip(x, y, e) {
  tooltip.replaceChildren(node('span', '', `${dateLabel(e)} / ${categories[e.category].name}`), node('b', '', e.title), node('small', '', e.place));
  placeTip(x, y);
}
function showClusterTip(cluster) {
  tooltip.replaceChildren(node('span', '', `${cluster.items.length}건 · 눌러서 확대`));
  for (const {e} of cluster.items.slice(0, 6)) tooltip.append(node('small', 'row', `${dateLabel(e)}  ${e.title}`));
  if (cluster.items.length > 6) tooltip.append(node('small', 'row', `외 ${cluster.items.length - 6}건`));
  placeTip(cluster.x, cluster.y);
}
function placeTip(x, y) {
  tooltip.hidden = false;
  const w = tooltip.offsetWidth;
  tooltip.style.left = `${Math.round(x > viewport.clientWidth - w - 24 ? x - w - 18 : x + 18)}px`;
  tooltip.style.top = `${Math.round(Math.min(viewport.clientHeight - tooltip.offsetHeight / 2 - 4, Math.max(tooltip.offsetHeight / 2 + 4, y)))}px`;
}

// ---------- 상세 ----------
function renderDetail(selected, list) {
  const detail = $('#detail');
  detail.replaceChildren();
  detail.classList.toggle('empty-detail', !selected);
  if (!selected) {
    const head = node('div', 'detail-head mono');
    head.append(node('span', '', '(03) 기록 사이의 시간'));
    const body = node('div', 'detail-body');
    const next = node('button', 'text-btn', '가장 가까운 사건으로 →');
    next.onclick = nearest;
    body.append(node('div', 'event-date', yearLabel(state.year)), node('p', 'summary', '이 주제와 시간 범위에는 수록된 사건이 없습니다. 범위를 넓히거나 가까운 사건으로 이동해보세요.'), next);
    detail.append(head, body);
    return;
  }
  const index = list.findIndex(e => e.id === selected.id);
  const head = node('div', 'detail-head mono');
  const cat = node('span');
  cat.append(glyphOf(selected), document.createTextNode(categories[selected.category].name));
  head.append(node('span', '', `(03) ${String(index + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`), cat);

  const body = node('div', 'detail-body');
  const place = node('div', 'place mono');
  place.append(node('span', 'place-region', regionOf(selected)));
  const locality = selected.place.split(' · ').slice(1).join(' · ');
  if (locality) place.append(node('span', 'place-locality', locality));
  body.append(node('div', 'event-date', dateLabel(selected)), node('h2', '', selected.title), place, node('div', 'relation mono', relation(selected)), node('p', 'summary', selected.summary));
  if (selected.note) body.append(node('p', 'note', selected.note));
  detail.append(head, body, noteForm(selected));
  const context = learningContext(selected);
  if (context) detail.append(context);

  const others = parallelEvents(events, selected);
  if (others.length) {
    const box = node('div', 'same-time');
    box.append(node('h3', '', '같은 무렵, 다른 곳에서'));
    for (const e of others) {
      const b = node('button');
      const description = node('span', 'parallel-description');
      description.append(node('strong', '', e.title), node('span', 'parallel-place', e.place), node('span', 'parallel-summary', e.summary));
      b.append(glyphOf(e), description, node('small', '', dateLabel(e)));
      b.onclick = () => { state.category = 'all'; jumpTo(e); };
      box.append(b);
    }
    detail.append(box);
  }

  const foot = node('div', 'detail-foot mono');
  const source = node('a', '', `${selected.source} ↗`);
  source.href = selected.url; source.target = '_blank'; source.rel = 'noopener noreferrer';
  const prev = node('button', '', '←'), next = node('button', '', '→');
  prev.setAttribute('aria-label', '목록의 이전 사건');
  next.setAttribute('aria-label', '목록의 다음 사건');
  prev.disabled = index <= 0;
  next.disabled = index === -1 || index >= list.length - 1;
  prev.onclick = () => choose(list[index - 1].id);
  next.onclick = () => choose(list[index + 1].id);
  foot.append(source, prev, next);
  detail.append(foot);
}

// ---------- 타임라인: 해마다 진행 중인 사건 수를 바코드처럼 ----------
const density = $('#density'), track = $('#track'), trackTip = $('#track-tip');
const densityCounts = new Map();
function drawDensity() {
  const [firstIndex,lastIndex] = renderTimelineScale();
  const dpr = devicePixelRatio || 1;
  const w = density.clientWidth, h = density.clientHeight;
  if (!w) return;
  if (density.width !== Math.round(w * dpr)) density.width = Math.round(w * dpr);
  if (density.height !== Math.round(h * dpr)) density.height = Math.round(h * dpr);
  const c = density.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  if (!densityCounts.has(state.category)) {
  const first = yearIndex(MIN), size = yearIndex(MAX) - first + 1;
  const changes = new Int32Array(size + 1);
  for (const e of events.filter(inCategory)) {
    const start = yearIndex(Math.max(MIN, e.start)) - first;
    const end = yearIndex(Math.min(MAX, e.end)) - first;
    if (start <= end) { changes[start]++; changes[end + 1]--; }
  }
  const counts = new Int32Array(size);
  let running = 0;
  for (let i = 0; i < size; i++) { running += changes[i]; counts[i] = running; }
  densityCounts.set(state.category, counts);
  }
  const counts = densityCounts.get(state.category).subarray(firstIndex - yearIndex(MIN), lastIndex - yearIndex(MIN) + 1);
  const peak = Math.max(1, ...counts);
  const bw = w / counts.length;
  counts.forEach((n, i) => {
    if (!n) return;
    const year = indexYear(firstIndex + i);
    const inside = year >= advanceYear(state.year, -state.window) && year <= advanceYear(state.year, state.window);
    c.fillStyle = inside ? INK : SOFT;
    const bh = Math.max(2, n / peak * (h - 2));
    c.fillRect(i * bw, h - bh, Math.max(.8, bw - .4), bh);
  });
  const band = $('#range-band');
  const from = Math.max(MIN, advanceYear(state.year, -state.window)), to = Math.min(MAX, advanceYear(state.year, state.window));
  const left = Math.max(firstIndex, yearIndex(from)), right = Math.min(lastIndex, yearIndex(to));
  band.style.left = `${(left - firstIndex) / (lastIndex - firstIndex) * 100}%`;
  band.style.width = `max(1px, ${(right - left) / (lastIndex - firstIndex) * 100}%)`;
}
const yearAt = clientX => {
  const box = track.getBoundingClientRect();
  const [start,end] = timelineBounds(state.year,focusedTimeline);
  return indexYear(Math.round(yearIndex(start) + Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * (yearIndex(end) - yearIndex(start))));
};
track.addEventListener('pointermove', e => {
  const year = yearAt(e.clientX);
  const count = events.filter(ev => inCategory(ev) && activeIn(ev, year)).length;
  trackTip.textContent = `${yearLabel(year)} / ${count}건`;
  const [start,end] = timelineBounds(state.year,focusedTimeline);
  trackTip.style.left = `${(yearIndex(year) - yearIndex(start)) / (yearIndex(end) - yearIndex(start)) * 100}%`;
  trackTip.hidden = false;

});
track.addEventListener('pointerleave', () => { trackTip.hidden = true; });

track.addEventListener('pointerdown', e => {
  if (e.target === $('#year')) return;
  stop();
  setYear(yearAt(e.clientX));
});

// ---------- 렌더 ----------
function render() {
  const list = filtered();
  if (!list.some(e => e.id === state.selected)) {
    const distance = e => Math.abs(e.start - state.year) + (activeIn(e, state.year) ? 0 : 1000);
    state.selected = [...list].sort((a, b) => distance(a) - distance(b))[0]?.id;
  }
  const selected = list.find(e => e.id === state.selected);
  const active = list.filter(e => activeIn(e, state.year));

  $('#big-year').textContent = yearLabel(state.year);
  renderEraGuide();
  $('#year-range').textContent = state.window ? intervalLabel(Math.max(MIN, advanceYear(state.year, -state.window)), Math.min(MAX, advanceYear(state.year, state.window))) : '해당 연도';
  $('#year-stat').textContent = `진행 중 ${String(active.length).padStart(2, '0')} / 범위 ${String(list.length).padStart(2, '0')}`;
  $('#year').value = yearIndex(state.year);
  $('#year-number').value = state.year;
  $('#year').setAttribute('aria-valuetext', `${yearLabel(state.year)}년`);
  const from = Math.max(MIN, advanceYear(state.year, -state.window)), to = Math.min(MAX, advanceYear(state.year, state.window));
  $('#range-label').textContent = `${state.window ? intervalLabel(from, to) : yearLabel(state.year)} / ${list.length}건`;
  $('#footer-count').textContent = `선별한 ${events.length}개 사건`;
  $('#info-coverage').textContent = `${intervalLabel(MIN,MAX)}년의 사건 ${events.length}개를 ${Object.keys(categories).length}가지 주제로 선별한 학습용 초안입니다. 문화에는 음악·영화·문학·미술·공연과 국제 행사가 포함됩니다. 시대·지역별 수록 밀도는 고르지 않으며, 2026년의 모든 사건을 망라하지 않습니다. 각 사건의 출처에서 더 자세한 기록을 확인하세요.`;
  $('#meta-count').textContent = `BC ${-MIN} — ${MAX} / ${events.length} EVENTS`;

  const windowAll = nearby(state.year, state.window, 'all');
  for (const [key, count] of Object.entries(chipCounts)) {
    count.textContent = String(key === 'all' ? windowAll.length : windowAll.filter(e => e.category === key).length).padStart(2, '0');
  }
  document.querySelectorAll('.filters button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.category === state.category)));

  const ticker = $('#ticker');
  ticker.replaceChildren();
  const now = events.filter(e => inCategory(e) && activeIn(e, state.year)).sort(byStart);
  ticker.append(node('b', '', `${yearLabel(state.year)} 진행 중`), node('span', 'sep', '—'));
  if (!now.length) ticker.append(document.createTextNode('수록된 사건 없음'));
  now.forEach((e, i) => {
    if (i) ticker.append(node('span', 'sep', '/'));
    const item = node('button', '', e.title);
    item.onclick = () => choose(e.id);
    ticker.append(item);
  });

  drawMap(list);
  renderMarkers(list);
  renderDetail(selected, list);
  renderJournal();
  drawDensity();

  const index = $('#events');
  index.replaceChildren();
  list.forEach((e, i) => {
    const li = node('li');
    const b = node('button', activeIn(e, state.year) ? 'on' : '');
    b.setAttribute('aria-pressed', String(e.id === state.selected));
    b.append(node('span', 'no', String(i + 1).padStart(2, '0')), node('span', 'yr', dateLabel(e)), glyphOf(e), node('span', 'ti', e.title), node('span', 'pl', shortPlace(e)), node('span', 'rel', relation(e)));
    b.onclick = () => { choose(e.id); };
    li.append(b);
    index.append(li);
  });
  if (!list.length) index.append(node('li', 'empty', '수록된 사건이 없습니다. 시간 범위를 넓히거나 다른 연도로 이동해보세요.'));

  const years = eventYears();
  $('#previous').disabled = !years.some(y => y < state.year);
  $('#next').disabled = !years.some(y => y > state.year);
  history.replaceState(null, '', `#${state.year}${state.selected ? `-${state.selected}` : ''}`);
}

function choose(id) {
  stop();
  state.selected = id;
  render();
}
function jumpTo(e) {
  stop();
  state.year = Math.max(MIN, Math.min(MAX, e.start));
  state.selected = e.id;
  render();
}
const eventYears = () => [...new Set(events.filter(inCategory).map(e => Math.max(MIN, e.start)))].sort((a, b) => a - b);
function nearest() {
  const years = eventYears();
  if (years.length) setYear(years.reduce((a, b) => (Math.abs(b - state.year) < Math.abs(a - state.year) ? b : a)));
}
function setYear(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) { render(); return; }
  const rounded = Math.round(number);
  const year = Math.max(MIN, Math.min(MAX, rounded === 0 ? (state.year < 0 ? 1 : -1) : rounded));
  if (year === state.year) return;
  state.year = year;
  render();
}

// ---------- 재생 ----------
const play = $('#play');
let playTimer;
function stop() {
  state.playing = false;
  clearTimeout(playTimer);
  play.textContent = '재생';
  play.setAttribute('aria-pressed', 'false');
}
function scheduleYear() {
  clearTimeout(playTimer);
  playTimer = setTimeout(() => {
    if (!state.playing) return;
    setYear(advanceYear(state.year, 1));
    if (state.year === MAX) stop();
    else scheduleYear();
  }, 1000 / state.speed);
}
play.onclick = () => {
  if (state.playing) { stop(); return; }
  if (state.year === MAX) setYear(MIN);
  state.playing = true;
  play.textContent = '정지';
  play.setAttribute('aria-pressed', 'true');
  scheduleYear();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

let pendingYear = 0;
$('#year').oninput = () => {
  stop();
  if (pendingYear) return;
  pendingYear = requestAnimationFrame(() => {
    pendingYear = 0;
    setYear(indexYear(Number($('#year').value)));
  });
};
$('#year-number').onchange = e => { stop(); setYear(e.target.value || state.year); };
$('#window').onchange = e => { state.window = Number(e.target.value); render(); };
$('#speed').onchange = e => { state.speed = Number(e.target.value); if (state.playing) scheduleYear(); };
$('#previous').onclick = () => { stop(); setYear(eventYears().filter(y => y < state.year).at(-1) ?? MIN); };
$('#next').onclick = () => { stop(); setYear(eventYears().find(y => y > state.year) ?? MAX); };
document.querySelectorAll('[data-year]').forEach(b => { b.onclick = () => { stop(); setYear(b.dataset.year); }; });
$('#random').onclick = () => { state.category = 'all'; jumpTo(events[Math.floor(Math.random() * events.length)]); };
$('#about').onclick = () => { stop(); $('#info').showModal(); };
$('#close-info').onclick = () => $('#info').close();

// ---------- 검색 ----------
const palette = $('#search'), searchInput = $('#search-input'), results = $('#search-results');
let hits = [], cursor = 0;
function openSearch() { stop(); palette.showModal(); searchInput.value = ''; runSearch(); searchInput.focus(); }
function runSearch() {
  const q = searchInput.value.trim().toLowerCase();
  hits = q
    ? events.filter(e => `${e.title} ${e.place} ${e.summary} ${e.start} ${dateLabel(e)} ${categories[e.category].name}`.toLowerCase().includes(q))
      .sort((a, b) => Number(!a.title.toLowerCase().includes(q)) - Number(!b.title.toLowerCase().includes(q)) || byStart(a, b))
    : [...events].sort(byStart);
  hits = hits.slice(0, 40);
  cursor = 0;
  paintResults();
}
function paintResults() {
  results.replaceChildren();
  if (!hits.length) { results.append(node('li', 'none', '찾는 사건이 없습니다.')); return; }
  hits.forEach((e, i) => {
    const li = node('li');
    const b = node('button');
    b.setAttribute('role', 'option');
    b.setAttribute('aria-selected', String(i === cursor));
    const text = node('span');
    text.append(node('b', '', e.title), node('small', '', e.place));
    b.append(glyphOf(e), text, node('span', 'yr', dateLabel(e)));
    b.onclick = () => pick(e);
    li.append(b);
    results.append(li);
  });
  results.children[cursor]?.scrollIntoView({block: 'nearest'});
}
function pick(e) { palette.close(); state.category = 'all'; jumpTo(e); }
searchInput.oninput = runSearch;
searchInput.onkeydown = e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); cursor = Math.min(hits.length - 1, cursor + 1); paintResults(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); cursor = Math.max(0, cursor - 1); paintResults(); }
  if (e.key === 'Enter' && hits[cursor]) pick(hits[cursor]);
};
$('#open-search').onclick = openSearch;
palette.addEventListener('click', e => { if (e.target === palette) palette.close(); });

// ---------- 키보드 ----------
window.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea, dialog')) return;
  if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || e.key === '/') { e.preventDefault(); openSearch(); return; }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const jump = e.shiftKey ? 10 : 1;
  if (e.key === 'ArrowRight') { e.preventDefault(); stop(); setYear(advanceYear(state.year, jump)); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); setYear(advanceYear(state.year, -jump)); }
  else if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); play.click(); }
  else if (e.key === ']') $('#next').click();
  else if (e.key === '[') $('#previous').click();
  else if (e.key === 'r' || e.key === 'R') $('#random').click();
});

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { transform(); drawDensity(); }, 120);
});

// 배경 앰비언트는 CSS 원근 격자(#ambient .plane)로만 그립니다.

// ---------- 시작 (#연도-사건 복원) ----------
const restored = parseYearHash(location.hash);
if (restored) {
  state.year = restored.year;
  if (restored.id && events.some(e => e.id === restored.id)) state.selected = restored.id;
}

render();
transform();
loadLand();
