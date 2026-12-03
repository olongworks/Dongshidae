import {events, categories, nearby, dateLabel, topicCatalog, matchesCategory, matchesTopic} from './events.js?v=a93f5cd67b';
import {MIN_YEAR, MAX_YEAR, yearLabel, intervalLabel, yearIndex, indexYear, advanceYear, yearDistance, parseYearHash, eras, eraFor, readingPaths, domainBounds, isDeepTime, ageLabel, densityBuckets, segmentedBounds, comparisonScene} from './learning.js?v=a93f5cd67b';
import {JOURNAL_KEY, cleanJournal, updateJournal} from './journal.js?v=a93f5cd67b';
import {DUEL_KEY, DISCOVERY_KEY, duelPool, pickPair, isEarlier, cleanIds, cleanDuel, regions, coverage, percent} from './game.js?v=a93f5cd67b';

const $ = selector => document.querySelector(selector);
let MIN = -12000, MAX = MAX_YEAR;
const MAP_W = 1080, MAP_H = 480;
const INK = '#0d0d0d', SOFT = '#b8b7b1';
const state = {year: 1968, window: 15, category: 'all', topic: 'all', selected: '19', playing: false, speed: 5, zoom: 1, x: 0, y: 0, mapMode: 'era'};

// 개인 기록은 브라우저 로컬에만 저장합니다.
let journal = [], journalStorageAvailable = true, journeyVisible = true, journalOpen = false;
try {
  journal = cleanJournal(JSON.parse(localStorage.getItem(JOURNAL_KEY) || '[]'), new Set(events.map(e => e.id)));
} catch { journalStorageAvailable = false; }

// ---------- 내 지도 밝히기: 본 사건·맞힌 사건·낚은 사건 주변의 지도가 채워집니다 ----------
let discovered = new Set(), discoveryStorage = true;
try {
  discovered = new Set(cleanIds(JSON.parse(localStorage.getItem(DISCOVERY_KEY) || '[]'), new Set(events.map(e => e.id))));
} catch { discoveryStorage = false; }
for (const entry of journal) discovered.add(entry.id);
function discover(ids) {
  let added = 0;
  for (const id of ids) if (id && events.some(e => e.id === id) && !discovered.has(id)) { discovered.add(id); added++; }
  if (!added) return 0;
  try { localStorage.setItem(DISCOVERY_KEY, JSON.stringify([...discovered])); discoveryStorage = true; } catch { discoveryStorage = false; }
  if (state.mapMode === 'discovery') drawMap(currentList);
  return added;
}

// ---------- 공용 ----------
// 픽셀 아이콘 (12×12). 한 칸이 화면 1px에 맞도록 그려서 경계가 고르게 보입니다.
const sprites = {
  sauropod: ['........###.', '........#.#.', '........##..', '........##..', '........##..', '.......###..', '...#######..', '..########..', '##########..', '...##..##...', '...##..##...', '..###..###..'],
  horned: ['..........#.', '.........##.', '.......#.#..', '.......####.', '...#########', '..##########', '.##########.', '###########.', '#..#######..', '...##..##...', '...#...#....', '..##..##....'],
  armored: ['............', '............', '....#.#.....', '...#####.#..', '..########..', '..#########.', '.###########', '############', '#..#######..', '...##..##...', '..###..###..', '............'],
  sailback: ['............', '.....##.....', '....####....', '....####....', '...######...', '...######...', '..##########', '..#########.', '##########..', '....##.##...', '....#...#...', '...##..##...'],
  raptor: ['........###.', '........#.##', '........####', '........##..', '.......###..', '.....######.', '....#####.#.', '#########...', '...#####....', '...##.##....', '...#...##...', '..##....##..'],
  crested: ['.......##...', '......####..', '.......#####', '.......#.###', '.......###..', '......####..', '....######..', '##########..', '..#######...', '...##.##....', '...#...#....', '..##..##....'],
  bird: ['#..........#', '##........##', '.##......##.', '..###..###..', '...######...', '....####....', '....######..', '.....###....', '.....##.....', '....##......', '...##.......', '............'],
  robot: ['.....##.....', '.....##.....', '..########..', '.#........#.', '.#.##..##.#.', '.#.##..##.#.', '.#........#.', '.#.######.#.', '.#........#.', '..########..', '...##..##...', '..###..###..'],
  question: ['...######...', '..##....##..', '..#......#..', '.........#..', '........##..', '......###...', '.....##.....', '.....##.....', '............', '.....##.....', '.....##.....', '............'],
  archive: ['.##########.', '.#........#.', '.#.######.#.', '.#........#.', '.#.######.#.', '.#........#.', '.#.####...#.', '.#........#.', '.#.######.#.', '.#........#.', '.##########.', '............'],
  broadcast: ['.#........#.', '..#......#..', '...#....#...', '.##########.', '#..........#', '#.########.#', '#.#..##..#.#', '#.#..##..#.#', '#.########.#', '#..........#', '.##########.', '..##....##..'],
  meteor: ['.........###', '.......###.#', '.....###..#.', '....###..#..', '...###..#...', '..######....', '.########...', '##..#####...', '##..#####...', '#########...', '.#######....', '..#####.....'],
  shell: ['....####....', '..########..', '.###....###.', '.##..##..##.', '###.####.###', '###.#..#.###', '###.#..#.###', '.##.####.##.', '.###....###.', '..########..', '....####....', '............'],
 dinosaur: ['......#####.', '......#.#.##', '......######', '......###...', '#....####...', '##..######..', '.########.#.', '..#######...', '...#####....', '...##.##....', '...#...#....', '..##..##....'],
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
  if (e.visual) return e.visual;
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
const inCategory = e => isDeepTime(e.start) === isDeepTime(state.year) && matchesCategory(e,state.category) && matchesTopic(e,state.topic);
// 기존 기록의 당시 국가·지역 표기를 사용합니다. 현대 국가로 추정 변환하지 않습니다.
const regionOf = e => e.place.split(' · ')[0];
const shortPlace = e => e.place.split(' · ').at(-1).replace(/^대표 지점 /, '');
function relation(e) {
  if (activeIn(e, state.year)) return e.approximate ? '이 무렵 · 약년' : e.start === e.end ? '이 해' : '진행 중';
  return e.start > state.year ? `${yearDistance(e.start, state.year)}년 뒤` : `${yearDistance(state.year, e.end)}년 전`;
}
const filtered = () => nearby(state.year, state.window, state.category).filter(inCategory).sort(byStart);

// ---------- 시대별 길잡이와 주제별 읽기 ----------
const eventsByTitle = new Map(events.map(e => [e.title, e]));
let timelineScale = 'auto', timelineKey = '', tourIndex = 0, tourStep = 0;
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
$('#timeline-focus').onclick = () => { timelineScale = timelineScale === 'era' ? 'auto' : 'era'; drawDensity(); };
$('#timeline-scale').onchange = e => { timelineScale=e.target.value; drawDensity(); };
$('#segment-prev').onclick = () => stepSegment(-1);
$('#segment-next').onclick = () => stepSegment(1);
function stepSegment(direction) {
 stop(); const [start,end]=segmentedBounds(state.year,state.window,timelineScale);
 setYear(direction < 0 ? Math.max(MIN,advanceYear(start,-1)) : Math.min(MAX,advanceYear(end,1)));
}
function renderTimelineScale() {
  const [start,end] = segmentedBounds(state.year,state.window,timelineScale);
  const first = yearIndex(start), last = yearIndex(end), key = `${first}:${last}`;
  $('#timeline-focus').setAttribute('aria-pressed', String(timelineScale === 'era'));
  $('#timeline-focus').textContent = timelineScale === 'era' ? '자동 구간' : '시대 조망';
  $('#timeline-scope-label').textContent = intervalLabel(start,end);
  $('#timeline-scale').value = timelineScale;
  $('#segment-prev').disabled = start <= MIN;
  $('#segment-next').disabled = end >= MAX;
  const range = $('#year'); range.min = first; range.max = last; range.value = yearIndex(state.year);
  if (timelineKey !== key) {
    timelineKey = key;
    const ticks = $('#timeline-ticks'); ticks.replaceChildren();
    const values = [first, ...[.25,.5,.75].map(t=>Math.round(first+(last-first)*t)), last];
    for (const value of [...new Set(values)]) {
      const y = indexYear(value), tick = node('span', '', yearLabel(y));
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
    state.year = era.focus; render(era.window);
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
    const e = events.find(e => e.id === entry.id);
    if (!e || e.unmapped) return null;
    const [mx, my] = project(e.lon, e.lat);
    const x = (mx - state.x) / w * vw, y = (my - state.y) / h * vh;
    const key = `${Math.round(x / 20)},${Math.round(y / 20)}`;
    const n = counts.get(key) || 0; counts.set(key, n + 1);
    // 같은 도시의 여러 기록도 번호를 구분할 수 있게 펼칩니다.
    const angle = -Math.PI / 4 + (n % 8) * Math.PI / 4, radius = 25 + Math.floor(n / 8) * 24;
    return {x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius, originX: x, originY: y};
  });
  if (points.length > 1) layer.append(svgNode('path', {class: 'journey-line', d: points.map((p, i) => p ? `${i && points[i-1] ? 'L' : 'M'}${p.x},${p.y}` : '').join(' ')}));
  points.forEach((p, i) => {
    if (!p) return;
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
  button.onclick = () => { stop(); state.category = key; state.topic='all'; if (key === 'nature' && !isDeepTime(state.year)) state.year = -67998050; if (key === 'viral' || key === 'war') {state.year = 2024; render(5);} else render(); };
  $('.filters').append(button);
}
for (const c of Object.values(categories)) {
  const item = node('span');
  item.append(glyph(c.icon), document.createTextNode(c.name));
  $('.legend').append(item);
}

// Facets use whole-collection counts; clicking an empty time window moves to its nearest record.
function renderTopics() {
  const bar = $('#topic-filters'), catalog = topicCatalog[state.category];
  bar.replaceChildren(); bar.hidden = !catalog;
  if (!catalog) return;
  for (const [key,label] of Object.entries(catalog)) {
    const candidates = events.filter(e => matchesCategory(e,state.category) && matchesTopic(e,key));
    const b = node('button','',label);
    b.append(node('small','',String(candidates.length)));
    b.setAttribute('aria-pressed', String(state.topic === key));
    b.onclick = () => {
      stop(); state.topic = key;
      if (!filtered().length && candidates.length) {
        const closest = [...candidates].sort((a,b)=>yearDistance(a.start,state.year)-yearDistance(b.start,state.year))[0];
        jumpTo(closest);
      } else render();
    };
    bar.append(b);
  }
}
let storyPage = 0, storySelection = '', storyListKey = '', storyCollapsed = false;
function renderMapStory(list, selected) {
  const pane = $('#map-story'); pane.replaceChildren();
  const natural = isDeepTime(state.year);
  const records = natural ? list.filter(e=>e.category==='nature') : list.filter(e=>e.unmapped);
  pane.hidden = !records.length;
  if (!records.length) return;
  const head = node('div','story-head');
  head.append(node('strong','',natural ? '생명의 도감' : '온라인 공간'),node('small','',natural ? '현재 지형 · 화석 기록' : '지리 위치 아님'));
  const toggle=node('button','',storyCollapsed ? '펼치기' : '접기');
  toggle.setAttribute('aria-expanded',String(!storyCollapsed));
  toggle.onclick=()=>{storyCollapsed=!storyCollapsed;renderMapStory(list,selected);};
  head.append(toggle);pane.append(head);
  if (storyCollapsed) return;
  if (natural) {
    const focus = records.find(e=>e.id===selected?.id) || records[0];
    const card = node('div','fossil-card'), art=node('div','fossil-art');
    art.append(glyphOf(focus));
    const caption=node('div','fossil-caption');
    caption.append(node('small','mono',focus.taxon || 'LIFE ON EARTH'),node('strong','',focus.title.replace('의 시대','')),node('small','',dateLabel(focus)));
    if (focus.diet) caption.append(node('span','',focus.diet));
    if (focus.bodyLength) {
      caption.append(node('span','',`추정 길이 약 ${focus.bodyLength} m`));
      const ruler=node('span','fossil-ruler'), measure=node('i');
      measure.style.width=`${Math.min(100,focus.bodyLength/35*100)}%`;ruler.append(measure);caption.append(ruler);
    }
    card.append(art,caption);pane.append(card);
    const nav=node('div','story-nav'), i=records.indexOf(focus);
    const prev=node('button','','←'), next=node('button','','→');
    prev.setAttribute('aria-label','앞선 자연사 기록');next.setAttribute('aria-label','다음 자연사 기록');
    prev.disabled=i===0;next.disabled=i===records.length-1;
    prev.onclick=()=>choose(records[i-1].id);next.onclick=()=>choose(records[i+1].id);
    nav.append(prev,node('span','',`${i+1} / ${records.length} · 형태를 단순화한 그림`),next);pane.append(nav);
    return;
  }
  const key=records.map(e=>e.id).join(','), selectedIndex=records.findIndex(e=>e.id===selected?.id);
  if (key !== storyListKey) {storyListKey=key;storyPage=0;}
  if (storySelection !== selected?.id) {storySelection=selected?.id;if(selectedIndex>=0)storyPage=Math.floor(selectedIndex/6);}
  const pages=Math.ceil(records.length/6); storyPage=Math.min(storyPage,pages-1);
  const board=node('div','signal-board'), hub=node('div','signal-hub');hub.append(glyph('computer'));board.append(hub);
  const positions=[[17,24],[50,16],[83,24],[17,76],[50,84],[83,76]];
  const wires=svgNode('svg',{class:'signal-wires',viewBox:'0 0 100 100',preserveAspectRatio:'none','aria-hidden':'true'});
  records.slice(storyPage*6,storyPage*6+6).forEach((e,i)=>{
    const [x,y]=positions[i];wires.append(svgNode('line',{x1:50,y1:50,x2:x,y2:y}));
    const b=node('button','signal-node');b.style.left=`${x}%`;b.style.top=`${y}%`;
    b.setAttribute('aria-pressed',String(e.id===selected?.id));b.title=`${dateLabel(e)} · ${e.title}${e.evidence ? ' · '+e.evidence : ''}`;
    const label=node('span','signal-label');label.append(node('small','',dateLabel(e)),node('strong','',e.title));
    b.append(glyphOf(e),label);b.onclick=()=>choose(e.id);board.append(b);
  });
  board.append(wires);pane.append(board);
  const nav=node('div','story-nav'),prev=node('button','','←'),next=node('button','','→');
  prev.setAttribute('aria-label','이전 온라인 사건 묶음');next.setAttribute('aria-label','다음 온라인 사건 묶음');
  prev.disabled=storyPage===0;next.disabled=storyPage===pages-1;
  prev.onclick=()=>{storyPage--;renderMapStory(list,selected);};next.onclick=()=>{storyPage++;renderMapStory(list,selected);};
  nav.append(prev,node('span','',`${storyPage+1} / ${pages} · ${records.length}개 · 연결선은 탐색용`),next);pane.append(nav);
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
let indexKey = '', indexShown = 12;
let heatKey = '';

function svgNode(tag, attrs) {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

async function loadLand() {
  try {
    const response = await fetch('./land.json?v=a93f5cd67b');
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
  heatKey = state.mapMode === 'discovery' ? `discovery:${discovered.size}` : list.map(e => e.id + ':' + Number(activeIn(e, state.year))).join(',');
  paintDots();
  renderDiscovery();
}
function heatFor(level) {
  if (level.key === heatKey) return level.heat;
  // 내 지도 모드: 연도와 상관없이 발견한 사건 주변만 밝힙니다.
  const discovery = state.mapMode === 'discovery';
  const source = discovery ? events.filter(e => discovered.has(e.id)) : currentList;
  const points = source.filter(e => !e.unmapped).map(e => [...project(e.lon, e.lat), discovery || activeIn(e, state.year) ? 1 : .55]);
  const sigma2 = 2 * (discovery ? 13 : 42) ** 2;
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

// 내 지도 진행률: 대륙별로 밝힌 점의 비율
// 내 지도 진행률은 기본 점 간격에서 따로 계산해 둡니다 (발견 수가 바뀔 때만).
const coverageCache = {key: '', value: null, max: null};
function lightCells(level, ids) {
  const points = events.filter(e => ids.has(e.id) && !e.unmapped).map(e => project(e.lon, e.lat));
  const sigma2 = 2 * 13 * 13, heat = new Float32Array(level.xs.length);
  for (let i = 0; i < level.xs.length; i++) {
    let h = 0;
    for (const [px, py] of points) {
      const d2 = (px - level.xs[i]) ** 2 + (py - level.ys[i]) ** 2;
      if (d2 < 3000) h += Math.exp(-d2 / sigma2);
    }
    heat[i] = Math.min(1, h);
  }
  return coverage(level.xs, level.ys, heat);
}
// 진행률의 100%는 '모든 사건을 발견했을 때 밝혀지는 만큼'입니다 (사건이 없는 바다·사막까지 요구하지 않음).
function discoveryStats() {
  const level = LEVELS[0];
  if (!level.xs) return null;
  coverageCache.max ||= lightCells(level, new Set(events.map(e => e.id)));
  const key = String(discovered.size);
  if (coverageCache.key !== key) {
    const mine = lightCells(level, discovered), max = coverageCache.max;
    coverageCache.key = key;
    coverageCache.value = {
      lit: mine.lit, total: max.lit,
      regions: Object.fromEntries(Object.entries(mine.regions).map(([id, c]) => [id, {lit: c.lit, total: max.regions[id].lit}])),
    };
  }
  return coverageCache.value;
}
function renderDiscovery() {
  const bar = $('#discovery-bar');
  const on = state.mapMode === 'discovery';
  bar.hidden = !on;
  $('#discovery-toggle').setAttribute('aria-pressed', String(on));
  if (!on) return;
  bar.replaceChildren();
  const stats = discoveryStats();
  const total = node('div', 'discovery-total');
  total.append(node('strong', '', stats ? `${percent(stats.lit, stats.total)}%` : '—'), node('span', '', `내 지도 · 발견 ${discovered.size}개`));
  const list = node('div', 'discovery-regions');
  for (const r of regions) {
    const c = stats?.regions[r.id];
    const item = node('span', 'discovery-region');
    const meter = node('i');
    const fill = node('b');
    fill.style.width = `${c ? percent(c.lit, c.total) : 0}%`;
    meter.append(fill);
    item.append(document.createTextNode(r.name), meter, node('small', '', c ? `${percent(c.lit, c.total)}%` : '—'));
    list.append(item);
  }
  bar.append(total, list, node('small', 'discovery-help', discovered.size ? (discoveryStorage ? '본 사건·맞힌 사건·낚은 사건 주변이 채워집니다.' : '저장 공간에 접근하지 못해 이번 화면에서만 기록됩니다.') : '사건을 열어보거나 "먼저일까, 나중일까"에서 맞히면 지도가 채워집니다.'));
}
$('#discovery-toggle').onclick = () => { state.mapMode = state.mapMode === 'discovery' ? 'era' : 'discovery'; drawMap(currentList); };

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
// 지도 상자의 가로세로 비율을 그대로 써서 지도가 찌그러지지 않습니다.
// 휴대폰처럼 상자가 세로로 길면, 빈 공간이 생기지 않도록 최소 배율을 높입니다.
const aspect = () => (viewport.clientHeight || MAP_H) / (viewport.clientWidth || MAP_W);
const minZoom = () => Math.max(1, MAP_W * aspect() / MAP_H);
const view = () => { const w = MAP_W / state.zoom; return {w, h: w * aspect()}; };
function clampView() {
  state.zoom = Math.max(minZoom(), Math.min(MAX_ZOOM, state.zoom));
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
    $('#zoom-out').disabled = state.zoom <= minZoom() + .01;
    $('#zoom-in').disabled = state.zoom >= MAX_ZOOM;
    tooltip.hidden = true;
    paintDots();
    renderMarkers(currentList);
    if (duel.active) renderDuelPins();
  });
}
const MAX_ZOOM = 8;
function zoomAt(next, sx, sy) {
  next = Math.max(minZoom(), Math.min(MAX_ZOOM, next));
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
$('#zoom-reset').onclick = () => { state.zoom = minZoom(); state.x = (MAP_W - view().w) / 2; state.y = 0; transform(); };
viewport.addEventListener('wheel', e => {
  if (fishing.active || e.target.closest('#map-story')) return;
  e.preventDefault();
  const box = viewport.getBoundingClientRect();
  zoomAt(state.zoom * Math.exp(-e.deltaY * .0022), e.clientX - box.left, e.clientY - box.top);
}, {passive: false});
let drag;
viewport.addEventListener('pointerdown', e => {
  if (fishing.active || e.target.closest('button, #map-story')) return;
  drag = {x: e.clientX, y: e.clientY, panX: state.x, panY: state.y};
  viewport.setPointerCapture(e.pointerId);
  viewport.classList.add('dragging');
});
viewport.addEventListener('pointermove', e => {
  if (!drag || pinch) return;
  const {w, h} = view();
  state.x = drag.panX - (e.clientX - drag.x) / viewport.clientWidth * w;
  state.y = drag.panY - (e.clientY - drag.y) / viewport.clientHeight * h;
  transform();
});
const endDrag = () => { drag = null; viewport.classList.remove('dragging'); };
// 두 손가락으로 벌리고 오므려 확대·축소합니다.
const touches = new Map();
let pinch = null;
const pinchState = () => {
  const [a, b] = [...touches.values()];
  const box = viewport.getBoundingClientRect();
  return {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2 - box.left, my: (a.y + b.y) / 2 - box.top};
};
viewport.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'touch') return;
  touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (touches.size === 2) { pinch = {...pinchState(), zoom: state.zoom}; drag = null; }
});
viewport.addEventListener('pointermove', e => {
  if (!touches.has(e.pointerId)) return;
  touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
  if (pinch && touches.size >= 2) { const now = pinchState(); zoomAt(pinch.zoom * now.d / pinch.d, now.mx, now.my); }
});
for (const type of ['pointerup', 'pointercancel']) viewport.addEventListener(type, e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; });
viewport.addEventListener('pointerup', endDrag);
viewport.addEventListener('pointercancel', endDrag);

// ---------- 마커: 겹치면 묶음, 확대하면 풀려서 라벨이 붙습니다 ----------
const CLUSTER_PX = 18;
const textWidth = text => [...text].reduce((sum, ch) => sum + (/[ㄱ-힝]/.test(ch) ? 10.5 : 6.4), 0) + 12;
const sceneCache=new Map();
function sceneFor(selected){
 if(!selected)return {peers:[],next:null};
 if(!sceneCache.has(selected.id))sceneCache.set(selected.id,comparisonScene(events,selected));
 return sceneCache.get(selected.id);
}
function renderMarkers(list) {
  const selectedEvent=events.find(e=>e.id===state.selected);
  const comparisonIds=new Set(sceneFor(selectedEvent).peers.map(p=>p.event.id));
  list=[...list,...events.filter(e=>comparisonIds.has(e.id) && !list.some(item=>item.id===e.id))];
  const layer = $('#markers');
  const vw = viewport.clientWidth, vh = viewport.clientHeight;
  const fragment = document.createDocumentFragment();
  const {w, h} = view();
  const placed = list.filter(e => !e.unmapped)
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
    const hit = item.e.id !== state.selected && !comparisonIds.has(item.e.id) && clusters.find(c => !c.fixed && Math.hypot(c.x - item.pos[0], c.y - item.pos[1]) < CLUSTER_PX);
    if (hit) hit.items.push(item); else clusters.push({x: item.pos[0], y: item.pos[1], items: [item], fixed: item.e.id === state.selected || comparisonIds.has(item.e.id)});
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
    marker.classList.toggle('comparison-marker', comparisonIds.has(e.id));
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
    marker.onclick = () => comparisonIds.has(e.id) ? openLearningEvent(e) : choose(e.id);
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
    label.onclick = () => comparisonIds.has(e.id) ? openLearningEvent(e) : choose(e.id);
    fragment.append(label);
  }
  layer.replaceChildren(fragment);
  renderJourneyMap();
  const inView = placed.length;
  $('#map-caption').textContent = `${yearLabel(state.year)} ${state.window ? `±${ageLabel(state.window)}` : ''} / ${list.length}건${state.zoom > 1 ? ` · 화면 안 ${inView}건` : ''}`;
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
  const facts = node('div','event-facts');
  if (selected.evidence) facts.append(node('span','evidence-badge',selected.evidence));
  if (selected.locationKind) facts.append(node('span','',selected.locationKind));
  if (selected.asOf) facts.append(node('span','',`${selected.asOf} 확인`));
  if (facts.children.length) body.append(facts);
  if (selected.note) body.append(node('p', 'note', selected.note));
  detail.append(head, body);
  const context = learningContext(selected);
  if (context) detail.append(context);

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
  foot.append(source);
  for (const ref of selected.extraSources || []) {
    const link=node('a','',`${ref.source} ↗`);link.href=ref.url;link.target='_blank';link.rel='noopener noreferrer';foot.append(link);
  }
  foot.append(prev,next);
  detail.append(foot);
}

// A shared comparison stage keeps the same-time view outside the detail column.
function renderComparison(selected) {
 const stage=$('#comparison');stage.replaceChildren();
 if(!selected){stage.append(node('p','comparison-empty','사건을 선택하면 같은 시기의 다른 기록을 함께 볼 수 있습니다.'));return;}
 const {peers,next}=sceneFor(selected);
 const head=node('div','comparison-head');
 const title=node('div');title.append(node('span','eyebrow mono',dateLabel(selected)),node('h2','',selected.unmapped?'같은 시기, 다른 기록':'그때, 다른 곳에서는'));
 const nextButton=node('button','scene-next',next?'다음 시점 →':'마지막 시점');
 nextButton.disabled=!next;
 if(next){nextButton.title=`${dateLabel(next)} · ${next.title}`;nextButton.onclick=()=>openLearningEvent(next);}
 const navigation=node('div','comparison-navigation');
 const overview=node('button','scene-overview','지도에서 함께 보기');
 overview.disabled=!peers.some(p=>!p.event.unmapped);
 overview.onclick=()=>{state.zoom=1;state.x=state.y=0;transform();};
 navigation.append(overview,nextButton);head.append(title,navigation);stage.append(head);
 const cards=node('div','comparison-cards');
 const primary=node('article','comparison-card comparison-primary');
 primary.append(node('span','comparison-tag','지금 보는 사건'),node('h3','',selected.title),node('p','comparison-place',selected.place),node('p','',selected.summary));
 cards.append(primary);
 for(const peer of peers){
  const e=peer.event,card=node('article','comparison-card');
  card.append(node('span','comparison-tag',peer.timing),node('h3','',e.title),node('p','comparison-place',`${dateLabel(e)} · ${e.place}`),node('p','',e.summary));
  const comparison=node('p','comparison-difference',peer.sameTopic ? `공통 주제 · ${categories[e.category].name}. 지역에 따라 전개와 결과가 어떻게 달랐을까요?` : `${categories[selected.category].name}의 사건과 같은 무렵, 이곳에서는 ${categories[e.category].name}의 변화가 기록되었습니다.`);
  card.append(comparison);
  const actions=node('div','comparison-actions'),open=node('button','','이 사건 살펴보기 ↗'),source=node('a','','출처 ↗');
  open.onclick=()=>openLearningEvent(e);source.href=e.url;source.target='_blank';source.rel='noopener noreferrer';
  actions.append(open,source);card.append(actions);cards.append(card);
 }
 if(!peers.length)cards.append(node('p','comparison-empty','현재 수록 자료에는 비교할 만한 동시대 기록이 없습니다. 다음 시점으로 이어서 탐색해보세요.'));
 stage.append(cards);
 const foot=node('div','comparison-footer');
 foot.append(node('small','','연대와 주제로 비교한 기록입니다. 사건 사이의 인과관계를 뜻하지 않습니다.'));
 const reflect=node('details','comparison-reflection');
 reflect.append(node('summary','',journal.some(item=>item.id===selected.id)?'✓ 나의 비교 메모':'비교하며 배운 점 남기기'),noteForm(selected));
 foot.append(reflect);stage.append(foot);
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
  const key = `${state.category}:${state.topic}:${firstIndex}:${lastIndex}`;
  if (!densityCounts.has(key)) {
    if (densityCounts.size > 32) densityCounts.clear();
    densityCounts.set(key, densityBuckets(events.filter(inCategory), indexYear(firstIndex), indexYear(lastIndex)));
  }
  const counts = densityCounts.get(key);
  const peak = Math.max(1, ...counts);
  const bw = w / counts.length;
  counts.forEach((n, i) => {
    if (!n) return;
    const year = indexYear(Math.round(firstIndex + i / counts.length * (lastIndex-firstIndex)));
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
  const [start,end] = segmentedBounds(state.year,state.window,timelineScale);
  return indexYear(Math.round(yearIndex(start) + Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * (yearIndex(end) - yearIndex(start))));
};
track.addEventListener('pointermove', e => {
  const year = yearAt(e.clientX);
  const count = events.filter(ev => inCategory(ev) && activeIn(ev, year)).length;
  trackTip.textContent = `${yearLabel(year)} / ${count}건`;
  const [start,end] = segmentedBounds(state.year,state.window,timelineScale);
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
let renderedDomain;
function render(windowOverride) {
  if (!topicCatalog[state.category]?.[state.topic]) state.topic = 'all';
  const deep = isDeepTime(state.year);
  [MIN, MAX] = domainBounds(state.year);
  if (renderedDomain !== deep) {
    renderedDomain = deep;
    state.window = deep ? 5000000 : 15;
    const choices = deep ? [0,100000,1000000,5000000,20000000] : [0,5,15,50,100,250,2500];
    $('#window').replaceChildren(...choices.map(n => {const o = node('option', '', n ? `±${ageLabel(n)}` : '해당 연도'); o.value = n; return o;}));
    timelineScale = 'auto';
    const scales = deep ? [1000000,10000000,50000000,100000000] : [5,20,50,100,200,500,1000,5000];
    $('#timeline-scale').replaceChildren(...[['auto','자동'],...scales.map(n=>[String(n),ageLabel(n)]),['era','시대 조망'],['all','전체']].map(([value,label])=>{const o=node('option','',label);o.value=value;return o;}));

    for (const o of $('#speed').children) o.textContent = `${o.value}${deep ? '장면' : '년'}/초`;
  }
  if (windowOverride !== undefined) state.window = windowOverride;
  $('#window').value = state.window;
  $('#year-number').min = MIN_YEAR;
  $('#natural-mode').setAttribute('aria-pressed', String(deep));
  $('#human-mode').setAttribute('aria-pressed', String(!deep));
  document.querySelectorAll('[data-era]').forEach(b => {b.hidden = isDeepTime(eras.find(e => e.id === b.dataset.era).start) !== deep;});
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
  $('#year').setAttribute('aria-valuetext', yearLabel(state.year));
  const from = Math.max(MIN, advanceYear(state.year, -state.window)), to = Math.min(MAX, advanceYear(state.year, state.window));
  $('#range-label').textContent = `${state.window ? intervalLabel(from, to) : yearLabel(state.year)} / ${list.length}건`;
  $('#footer-count').textContent = `선별한 ${events.length}개 사건`;
  $('#info-coverage').textContent = `${intervalLabel(MIN_YEAR,MAX_YEAR)}의 사건 ${events.length}개를 ${Object.keys(categories).length}가지 주제로 선별한 학습용 초안입니다. 문화에는 음악·영화·문학·미술·공연과 국제 행사가 포함됩니다. 시대·지역별 수록 밀도는 고르지 않으며, 2026년의 모든 사건을 망라하지 않습니다. 각 사건의 출처에서 더 자세한 기록을 확인하세요.`;
  $('#meta-count').textContent = `${deep ? "자연·선사" : "문명·세계사"} / ${events.length} EVENTS`;

  const windowAll = nearby(state.year, state.window, 'all').filter(e => isDeepTime(e.start) === deep);
  for (const [key, count] of Object.entries(chipCounts)) {
    count.textContent = String(key === 'all' ? windowAll.length : windowAll.filter(e => matchesCategory(e,key)).length).padStart(2, '0');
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
  renderComparison(selected);
  renderTopics();
  renderMapStory(list, selected);
  renderJournal();
  drawDensity();

  const index = $('#events');
  index.replaceChildren();
  const INDEX_STEP = 12;
  if (indexKey !== `${state.year}/${state.window}/${state.category}/${state.topic}`) { indexKey = `${state.year}/${state.window}/${state.category}/${state.topic}`; indexShown = INDEX_STEP; }
  const selectedAt = list.findIndex(e => e.id === state.selected);
  const shown = Math.max(indexShown, selectedAt + 1);
  list.slice(0, shown).forEach((e, i) => {
    const li = node('li');
    const b = node('button', activeIn(e, state.year) ? 'on' : '');
    b.setAttribute('aria-pressed', String(e.id === state.selected));
    b.append(node('span', 'no', String(i + 1).padStart(2, '0')), node('span', 'yr', dateLabel(e)), glyphOf(e), node('span', 'ti', e.title), node('span', 'pl', shortPlace(e)), node('span', 'rel', relation(e)));
    b.onclick = () => { choose(e.id); };
    li.append(b);
    index.append(li);
  });
  if (!list.length) index.append(node('li', 'empty', '수록된 사건이 없습니다. 시간 범위를 넓히거나 다른 연도로 이동해보세요.'));
  if (list.length > shown) {
    const li = node('li', 'index-more');
    const more = node('button', 'index-more-button', `더 보기 · ${list.length - shown}개 남음`);
    more.onclick = () => { indexShown = shown + 24; render(); };
    li.append(more);
    index.append(li);
  }

  const years = eventYears();
  $('#previous').disabled = !years.some(y => y < state.year);
  $('#next').disabled = !years.some(y => y > state.year);
  history.replaceState(null, '', `#${state.year}${state.selected ? `-${state.selected}` : ''}`);
}

function choose(id) {
  stop();
  state.selected = id;
  discover([id]);
  focusEvent(events.find(e => e.id === id));
  render();
}
function jumpTo(e) {
  stop();
  discover([e.id]);
  if (!matchesCategory(e,state.category)) state.category='all';
  if (!matchesTopic(e,state.topic)) state.topic='all';
  state.year = e.start;
  focusEvent(e);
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
  const year = Math.max(MIN_YEAR, Math.min(MAX_YEAR, rounded === 0 ? (state.year < 0 ? 1 : -1) : rounded));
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
    setYear(isDeepTime(state.year) ? (eventYears().find(y => y > state.year) ?? MAX) : advanceYear(state.year, 1));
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
    ? events.filter(e => `${e.title} ${e.place} ${e.summary} ${e.start} ${dateLabel(e)} ${categories[e.category].name} ${e.taxon || ''} ${(e.topics || []).join(' ')}`.toLowerCase().includes(q))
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
  if (fishing.active) {if(e.key==='Escape')closeFishing();return;}
  if (duel.active) {
    if (e.key === 'Escape') closeDuel();
    else if (e.key === 'ArrowLeft' || e.key === '1') { e.preventDefault(); answerDuel(0); }
    else if (e.key === 'ArrowRight' || e.key === '2') { e.preventDefault(); answerDuel(1); }
    else if ((e.key === 'Enter' || e.key === ' ') && duel.answer) { e.preventDefault(); continueDuel(); }
    return;
  }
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
  resizeTimer = setTimeout(() => { transform(); drawDensity(); if(fishing.active)renderFishing(); }, 120);
});

// 배경 앰비언트는 CSS 원근 격자(#ambient .plane)로만 그립니다.

// Only the map camera moves on explicit selection; page scroll stays untouched.
function focusEvent(e) {
  if (!e || e.unmapped) return;
  state.zoom = Math.max(2, state.zoom);
  const [x,y] = project(e.lon,e.lat), {w,h} = view();
  state.x = x-w/2; state.y = y-h/2;
  transform();
}
$('#natural-mode').onclick = () => {stop(); state.category='all'; state.topic='all'; state.year=-67998050; render();};
$('#human-mode').onclick = () => {stop(); state.category='all'; state.topic='all'; state.year=1968; render();};
// ---------- 시간 낚시: five catches, no timer or wrong answers ----------
const FISHING_KEY='dongshidae-fishing-v1';
const fishingEras=[{start:1860,end:1879},{start:1910,end:1929},{start:1950,end:1969},{start:1980,end:1999},{start:2000,end:2026},{start:1750,end:1799},{start:1400,end:1499}];
const fishing={active:false,round:0,deck:[],caught:[],seen:[],albums:[],sound:true,audio:null,saved:true};
try {
 const saved=JSON.parse(localStorage.getItem(FISHING_KEY)||'null');
 if(saved){fishing.seen=[...new Set((Array.isArray(saved.seen)?saved.seen:[]).filter(id=>events.some(e=>e.id===id)))];
 fishing.albums=(Array.isArray(saved.albums)?saved.albums:[]).filter(a=>Array.isArray(a.ids)&&a.ids.length===5&&a.ids.every(id=>events.some(e=>e.id===id))).slice(-12);
 fishing.round=Number.isSafeInteger(saved.round)&&saved.round>=0?saved.round:fishing.albums.length;}
}catch{fishing.saved=false;}
discover(fishing.seen);
function fishingDeck(era,seen,random=Math.random){
 const pool=events.filter(e=>!e.unmapped && e.start>=era.start && e.start<=era.end);
 // Shuffle unseen records first, then favour a geographically different next catch.
 const shuffled=pool.map(e=>({e,r:random()})).sort((a,b)=>Number(seen.includes(a.e.id))-Number(seen.includes(b.e.id)) || a.r-b.r).map(x=>x.e);
 const picked=[];
 while(shuffled.length&&picked.length<5){
  let i=shuffled.findIndex(e=>!seen.includes(e.id)&&picked.every(p=>Math.hypot(e.lon-p.lon,e.lat-p.lat)>18));
  if(i<0)i=0;picked.push(shuffled.splice(i,1)[0]);
 }
 return picked;
}
function fishingSound(step){
 if(!fishing.sound)return;
 try{
 const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
 fishing.audio ||= new Audio();const ctx=fishing.audio;ctx.resume().catch(()=>{});
 const osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
 osc.type='sine';osc.frequency.value=[392,440,523.25,587.33,783.99][step%5];
 gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(.065,now+.012);gain.gain.exponentialRampToValueAtTime(.001,now+.28);
 osc.connect(gain);gain.connect(ctx.destination);osc.start(now);osc.stop(now+.3);
 }catch{}
}
function persistFishing(){
 try{localStorage.setItem(FISHING_KEY,JSON.stringify({seen:fishing.seen,albums:fishing.albums,round:fishing.round}));fishing.saved=true;}catch{fishing.saved=false;}
}
function startFishing(){
 stop();if(duel.active)closeDuel();if(!fishing.active)fishing.camera={zoom:state.zoom,x:state.x,y:state.y};
 fishing.active=true;$('.page').classList.add('fishing-mode');
 state.zoom=1;state.x=state.y=0;transform();
 if(!fishing.deck.length)newFishingRound();else renderFishing();
}
function closeFishing(){
 fishing.active=false;if(fishing.camera)Object.assign(state,fishing.camera);
 $('.page').classList.remove('fishing-mode');
 for(const id of ['#fishing-toolbar','#fishing-water','#fishing-reveal','#fishing-album'])$(id).hidden=true;
 fishing.audio?.suspend().catch(()=>{});render();transform();
}
function newFishingRound(){
 const era=fishingEras[fishing.round%fishingEras.length];
 fishing.deck=fishingDeck(era,fishing.seen);fishing.caught=[];
 $('#fishing-reveal').replaceChildren();$('#fishing-reveal').hidden=true;
 renderFishing();
}
function catchMoment(id){
 if(!fishing.active || fishing.caught.includes(id) || !fishing.deck.some(e=>e.id===id) || fishing.caught.length>=5)return;
 const e=events.find(e=>e.id===id),fresh=!fishing.seen.includes(id);
 fishing.caught.push(id);if(fresh)fishing.seen.push(id);discover([id]);
 fishingSound(fishing.caught.length-1);
 if(fishing.caught.length===5){fishing.albums.push({ids:[...fishing.caught],era:fishing.round%fishingEras.length});fishing.albums=fishing.albums.slice(-12);fishing.round++;}
 persistFishing();renderFishing();
 const reveal=$('#fishing-reveal');reveal.replaceChildren();reveal.hidden=false;
 const art=node('div','catch-art');art.append(glyphOf(e));
 for(let i=0;i<8;i++){const dot=node('i','catch-spark');dot.style.setProperty('--angle',`${i*45}deg`);art.append(dot);}
 reveal.append(art,node('span','catch-status',fresh?'새로운 장면':'다시 만난 장면'),node('strong','',e.title),node('small','',`${dateLabel(e)} · ${e.place}`));
}
function renderFishing(){
 if(!fishing.active)return;
 const complete=fishing.caught.length===5,era=fishingEras[(complete?fishing.round-1:fishing.round)%fishingEras.length];
 const toolbar=$('#fishing-toolbar');toolbar.hidden=false;toolbar.replaceChildren();
 const heading=node('div','fishing-heading');heading.append(node('small','mono','TIME FISHING'),node('h2','',`${era.start}–${era.end}`),node('span','',complete?'세계의 한 장면 완성!':'반짝이는 빛을 톡, 잡아보세요.'));
 const actions=node('div','fishing-actions'),sound=node('button','',fishing.sound?'소리 켜짐':'소리 꺼짐'),leave=node('button','','탐색으로 돌아가기');
 sound.setAttribute('aria-pressed',String(fishing.sound));sound.onclick=()=>{fishing.sound=!fishing.sound;renderFishing();};leave.onclick=closeFishing;
 actions.append(node('span','mono',`${fishing.caught.length} / 5 · 수집 ${fishing.seen.length}`),sound,leave);toolbar.append(heading,actions);
 const water=$('#fishing-water');water.hidden=false;water.replaceChildren();
 const available=fishing.deck.filter(e=>!fishing.caught.includes(e.id)).slice(0,viewport.clientWidth<600?1:3),placed=[];
 for(const e of available){
  const [x,y]=project(e.lon,e.lat),left=x/MAP_W*100,top=y/MAP_H*100;
  placed.push({left,top});
  const light=node('button','time-light');light.style.left=`${left}%`;light.style.top=`${top}%`;light.style.setProperty('--delay',`${placed.length*-.6}s`);
  light.setAttribute('aria-label',`빛 잡기 · ${e.place}`);light.append(node('span','','✦'));light.onclick=()=>catchMoment(e.id);water.append(light);
 }
 const album=$('#fishing-album');album.hidden=false;album.replaceChildren();
 const strip=node('div','fishing-strip');
 for(let i=0;i<5;i++){
  const e=events.find(e=>e.id===fishing.caught[i]),slot=node('div',e?'fishing-slot filled':'fishing-slot');
  if(e){slot.append(glyphOf(e),node('small','',dateLabel(e)),node('strong','',e.title),node('span','',e.place));
   const inspect=node('button','','살펴보기 ↗');inspect.onclick=()=>{closeFishing();openLearningEvent(e);};slot.append(inspect);
  }else slot.append(node('span','slot-number mono',String(i+1).padStart(2,'0')),node('small','','아직 만나지 않은 장면'));
  strip.append(slot);
 }
 album.append(strip);
 const bottom=node('div','fishing-bottom');
 bottom.append(node('small','',fishing.saved?'수집한 장면은 이 브라우저에 저장됩니다.':'저장 공간에 접근하지 못했습니다. 이번 화면에서만 수집됩니다.'));
 if(complete){const next=node('button','fishing-next','다른 시대로 한 번 더 →');next.onclick=newFishingRound;bottom.append(next);}
 album.append(bottom);
 if(fishing.albums.length){
  const shelf=node('details','fishing-shelf');shelf.open=complete;shelf.append(node('summary','',`완성한 세계 · ${fishing.albums.length}장`));
  const gallery=node('div','fishing-gallery');
  for(const item of [...fishing.albums].reverse()){
   const card=node('article','fishing-postcard'),records=item.ids.map(id=>events.find(e=>e.id===id));
   card.append(node('strong','',`${Math.min(...records.map(e=>e.start))}–${Math.max(...records.map(e=>e.start))}`));
   const scene=node('div','postcard-scene');
   records.forEach((e,i)=>{const piece=node('button','postcard-piece');piece.style.setProperty('--i',i);piece.append(glyphOf(e));piece.title=`${e.title} · ${dateLabel(e)}`;piece.setAttribute('aria-label',piece.title);piece.onclick=()=>{closeFishing();openLearningEvent(e);};scene.append(piece);});
   card.append(scene,node('small','',records.map(e=>e.title).join(' · ')));gallery.append(card);
  }
  shelf.append(gallery);album.append(shelf);
 }
}
$('#fishing-start').onclick=startFishing;

// ---------- 먼저일까, 나중일까: 두 장면 중 먼저 일어난 쪽 고르기 (시간 제한 없음) ----------
const duelEvents = duelPool(events);
const duel = {active: false, pair: null, answer: null, streak: 0, recent: [], added: 0, camera: null, mode: 'era', timer: 0, best: 0, played: 0, correct: 0};
try { Object.assign(duel, cleanDuel(JSON.parse(localStorage.getItem(DUEL_KEY) || 'null'))); } catch {}
function saveDuel() { try { localStorage.setItem(DUEL_KEY, JSON.stringify({best: duel.best, played: duel.played, correct: duel.correct})); } catch {} }
function duelTone(right) {
  if (!fishing.sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    fishing.audio ||= new Audio(); const ctx = fishing.audio; ctx.resume().catch(() => {});
    (right ? [523.25, 783.99] : [220, 174.61]).forEach((f, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime + i * .09;
      osc.type = right ? 'sine' : 'triangle'; osc.frequency.value = f;
      gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.06, t + .012); gain.gain.exponentialRampToValueAtTime(.001, t + .22);
      osc.connect(gain); gain.connect(ctx.destination); osc.start(t); osc.stop(t + .24);
    });
  } catch {}
}
function startDuel() {
  stop();
  if (fishing.active) closeFishing();
  if (!duel.active) { duel.camera = {zoom: state.zoom, x: state.x, y: state.y}; duel.mode = state.mapMode; }
  duel.active = true;
  state.mapMode = 'discovery';
  $('.page').classList.add('duel-mode');
  state.zoom = 1; state.x = state.y = 0; transform();
  duel.streak = 0;
  nextDuel();
  drawMap(currentList);
}
function closeDuel() {
  clearTimeout(duel.timer);
  duel.active = false;
  if (duel.camera) Object.assign(state, duel.camera);
  state.mapMode = duel.mode;
  $('.page').classList.remove('duel-mode');
  $('#duel-panel').hidden = true;
  $('#duel-pins').hidden = true;
  render(); transform();
}
function nextDuel() {
  clearTimeout(duel.timer);
  duel.pair = pickPair(duelEvents, duel.streak, Math.random, duel.recent);
  duel.answer = null; duel.added = 0;
  duel.recent = [...duel.recent, ...duel.pair.map(e => e.id)].slice(-80);
  renderDuel();
}
function continueDuel() {
  if (!duel.answer) return;
  if (!duel.answer.right) duel.streak = 0;
  nextDuel();
}
function answerDuel(index) {
  if (!duel.active || duel.answer || !duel.pair) return;
  const pick = duel.pair[index], other = duel.pair[1 - index];
  const right = isEarlier(pick, other);
  duel.answer = {index, right};
  duel.played++;
  if (right) { duel.correct++; duel.streak++; duel.best = Math.max(duel.best, duel.streak); }
  saveDuel();
  duel.added = discover(duel.pair.map(e => e.id));
  duelTone(right);
  renderDuel();
  // 맞히면 잠시 결과를 보여준 뒤 바로 다음 문제로 넘어갑니다.
  if (right) duel.timer = setTimeout(() => { if (duel.active && duel.answer?.right) nextDuel(); }, 1400);
}
function renderDuel() {
  if (!duel.active) return;
  const panel = $('#duel-panel');
  panel.hidden = false;
  panel.replaceChildren();
  const stats = discoveryStats();
  const head = node('div', 'duel-head');
  const title = node('div', 'duel-title');
  title.append(node('small', 'mono', 'EARLIER OR LATER'), node('h2', '', '먼저 일어난 쪽은?'));
  const score = node('div', 'duel-score');
  const streak = node('span', 'duel-streak');
  streak.append(node('b', '', String(duel.streak)), node('small', 'mono', '연속'));
  const best = node('span', '');
  best.append(node('b', '', String(duel.best)), node('small', 'mono', '최고'));
  const map = node('span', '');
  map.append(node('b', '', stats ? `${percent(stats.lit, stats.total)}%` : '—'), node('small', 'mono', '내 지도'));
  const leave = node('button', 'duel-leave', '탐색으로 돌아가기');
  leave.onclick = closeDuel;
  score.append(streak, best, map, leave);
  head.append(title, score);

  const cards = node('div', 'duel-cards');
  const [a, b] = duel.pair;
  const earlier = a.start < b.start ? a : b;
  const built = [];
  duel.pair.forEach((e, i) => {
    const card = node('button', 'duel-card');
    if (duel.answer) {
      card.classList.toggle('earlier', e === earlier);
      card.classList.toggle('picked', duel.answer.index === i);
      card.classList.toggle('wrong', duel.answer.index === i && !duel.answer.right);
      card.disabled = true;
    }
    card.setAttribute('aria-label', `${i ? '오른쪽' : '왼쪽'} · ${e.title} · ${e.place}`);
    const top = node('div', 'duel-card-top');
    top.append(node('span', 'duel-key mono', i ? 'B · →' : 'A · ←'), glyphOf(e));
    card.append(top, node('strong', '', e.title), node('small', '', e.place));
    card.append(node('span', 'duel-year mono', duel.answer ? dateLabel(e) : '????'));
    if (duel.answer) card.append(node('span', 'duel-tag mono', e === earlier ? '먼저' : '나중'));
    card.onclick = () => answerDuel(i);
    built.push(card);
  });
  cards.append(built[0], node('span', 'duel-vs mono', 'VS'), built[1]);

  const foot = node('div', 'duel-foot');
  if (duel.answer) {
    const gap = Math.abs(a.start - b.start);
    const message = duel.answer.right
      ? `정답! ${gap.toLocaleString('ko-KR')}년 차이였어요.`
      : `아쉬워요. ‘${earlier.title}’이 ${gap.toLocaleString('ko-KR')}년 먼저예요. 이번 기록 ${duel.streak}연속.`;
    foot.append(node('p', duel.answer.right ? 'duel-result right' : 'duel-result wrong', message + (duel.added ? ` 지도에 새 장면 ${duel.added}개가 밝혀졌어요.` : '')));
    const next = node('button', 'duel-next', duel.answer.right ? '다음 →' : '한 판 더 →');
    next.onclick = continueDuel;
    const look = node('button', 'duel-look', '이 사건들 살펴보기 ↗');
    look.onclick = () => { const target = duel.answer.right ? earlier : duel.pair[duel.answer.index]; closeDuel(); openLearningEvent(target); };
    foot.append(look, next);
  } else {
    foot.append(node('p', 'duel-result', globalThis.matchMedia?.('(max-width: 700px)').matches ? '연도를 몰라도 괜찮아요. 감으로 골라보세요.' : '연도를 몰라도 괜찮아요. 감으로 골라보세요. ← → 키로도 고를 수 있어요.'));
  }
  panel.append(head, cards, foot);
  renderDuelPins();
}
// 지도 위에 두 사건의 위치를 A·B로 표시합니다.
function renderDuelPins() {
  const pins = $('#duel-pins');
  pins.hidden = !duel.active;
  pins.replaceChildren();
  if (!duel.active || !duel.pair) return;
  const {w} = view(), scale = viewport.clientWidth / w;
  duel.pair.forEach((e, i) => {
    const [x, y] = project(e.lon, e.lat);
    const pin = node('span', 'duel-pin mono', i ? 'B' : 'A');
    pin.style.left = `${Math.round((x - state.x) * scale)}px`;
    pin.style.top = `${Math.round((y - state.y) * scale)}px`;
    if (duel.answer) pin.append(node('small', '', dateLabel(e)));
    pins.append(pin);
  });
}
$('#duel-start').onclick = startDuel;

// ---------- 시작 (#연도-사건 복원) ----------
const restored = parseYearHash(location.hash);
if (restored) {
  state.year = restored.year;
  if (restored.id && events.some(e => e.id === restored.id)) state.selected = restored.id;
}

render();
// 휴대폰처럼 지도가 확대된 채 시작하면, 고른 사건을 가운데에 둡니다.
if (minZoom() > 1.05) {
  const first = events.find(e => e.id === state.selected && !e.unmapped);
  if (first) { const [x, y] = project(first.lon, first.lat), {w, h} = view(); state.x = x - w / 2; state.y = y - h / 2; }
}
transform();
loadLand();
