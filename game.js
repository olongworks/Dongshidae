// 게임 규칙: '먼저일까, 나중일까'와 '내 지도 밝히기'. DOM 없이 테스트할 수 있게 분리했습니다.
export const DUEL_KEY = 'dongshidae-duel-v1';
export const DISCOVERY_KEY = 'dongshidae-discovered-v1';
const MAP_W = 1080, MAP_H = 480;

// 연도가 확실하고 지도에 찍히는 문명 시대 사건만 씁니다.
export const duelPool = events => events.filter(e => !e.unmapped && e.start >= -3000 && Number.isFinite(e.lon) && Number.isFinite(e.lat));

// 연속 기록이 길수록 두 사건의 연도 차이가 좁아집니다 (쉬움 300년 → 어려움 3년).
export const gapFor = streak => Math.max(3, Math.round(300 / (1 + streak * .45)));

// 두 사건을 고릅니다: 연도 차이는 [gap, gap×4], 서로 먼 지역, 최근에 나온 사건은 피합니다.
export function pickPair(pool, streak, random = Math.random, recent = []) {
  const gap = gapFor(streak), maxGap = gap * 4;
  const fresh = pool.filter(e => !recent.includes(e.id));
  const source = fresh.length > 40 ? fresh : pool;
  for (let tries = 0; tries < 400; tries++) {
    const a = source[Math.floor(random() * source.length)];
    const b = source[Math.floor(random() * source.length)];
    if (!a || !b || a.id === b.id) continue;
    const diff = Math.abs(a.start - b.start);
    const strict = tries < 300;
    if (diff < (strict ? gap : 1) || (strict && diff > maxGap)) continue;
    if (strict && Math.hypot(a.lon - b.lon, a.lat - b.lat) < 15) continue;
    return random() < .5 ? [a, b] : [b, a];
  }
  const sorted = [...source].sort((x, y) => x.start - y.start);
  return [sorted[0], sorted.at(-1)];
}

export const isEarlier = (pick, other) => pick.start < other.start;

// 저장된 값에서 지금 데이터에 있는 사건 id만 남깁니다.
export function cleanIds(value, validIds) {
  return [...new Set((Array.isArray(value) ? value : []).filter(id => typeof id === 'string' && validIds.has(id)))];
}
export function cleanDuel(value) {
  const n = key => (Number.isSafeInteger(value?.[key]) && value[key] >= 0 ? value[key] : 0);
  return {best: n('best'), played: n('played'), correct: n('correct')};
}

// 대륙 구분 (대략적인 경도·위도 경계)
export const regions = [
  {id: 'americas', name: '아메리카'},
  {id: 'europe', name: '유럽'},
  {id: 'africa', name: '아프리카'},
  {id: 'asia', name: '아시아'},
  {id: 'oceania', name: '오세아니아'},
];
export function regionOf(lon, lat) {
  if (lon > 110 && lat < -10) return 'oceania';
  if (lon < -25) return 'americas';
  if (lat >= 36 && lon < 45) return 'europe';
  if (lat < 36 && lon < 52 && !(lat > 12 && lon >= 34)) return 'africa';
  return 'asia';
}
const unproject = (x, y) => [x / MAP_W * 360 - 180, 85 - y / MAP_H * 145];

// 지도 점(xs, ys: 지도 좌표) 가운데 밝혀진(heat ≥ threshold) 비율을 대륙별로 셉니다.
export function coverage(xs, ys, heat, threshold = .12) {
  const result = Object.fromEntries(regions.map(r => [r.id, {lit: 0, total: 0}]));
  let lit = 0;
  for (let i = 0; i < xs.length; i++) {
    const region = result[regionOf(...unproject(xs[i], ys[i]))];
    region.total++;
    if (heat[i] >= threshold) { region.lit++; lit++; }
  }
  return {lit, total: xs.length, regions: result};
}
export const percent = (lit, total) => (total ? Math.round(lit / total * 1000) / 10 : 0);
