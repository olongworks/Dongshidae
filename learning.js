export const MIN_YEAR = -540998050, MAX_YEAR = 2026;
export const HUMAN_MIN = -12000;
export const isDeepTime = year => year < HUMAN_MIN;
export const domainBounds = year => isDeepTime(year) ? [MIN_YEAR, HUMAN_MIN - 1] : [HUMAN_MIN, MAX_YEAR];
export const ageLabel = years => years >= 100000000 ? `${+(years/100000000).toFixed(3)}억 년` : years >= 10000 ? `${+(years/10000).toFixed(2)}만 년` : `${years.toLocaleString('ko-KR')}년`;
// 역사적 연대에는 0년이 없습니다. 간격 연산은 연속 좌표로 변환합니다.
export const yearIndex = year => year < 0 ? year + 1 : year;
export const indexYear = index => index <= 0 ? index - 1 : index;
export const advanceYear = (year, amount) => indexYear(yearIndex(year) + amount);
export const yearDistance = (a, b) => Math.abs(yearIndex(a) - yearIndex(b));
export const yearLabel = year => isDeepTime(year) ? `${ageLabel(1950 - year)} 전` : year < 0 ? `기원전 ${Math.abs(year)}` : `서기 ${year}`;
export function intervalLabel(start, end) {
  if (start === end) return yearLabel(start);
  if (isDeepTime(start) || isDeepTime(end)) return `${yearLabel(start)} – ${yearLabel(end)}`;
  if (start < 0 && end < 0) return `기원전 ${-start}–${-end}`;
  if (start > 0 && end > 0) return `${start}–${end}`;
  return `${yearLabel(start)}–${yearLabel(end)}`;
}
export function parseYearHash(hash) {
  const match = /^#(-?\d+)(?:-(\d+))?$/.exec(hash);
  if (!match) return null;
  const year = Number(match[1]);
  return year !== 0 && year >= MIN_YEAR && year <= MAX_YEAR ? {year, id: match[2]} : null;
}
// 탐색 편의를 위한 세계사 구간이며, 모든 지역이 같은 단계로 발전했다는 뜻은 아닙니다.
export const eras = [
{"id": "paleo", "start": -540998050, "end": -251998051, "title": "고생대", "focus": -540998050, "window": 2000000, "summary": "바다의 동물 다양화에서 페름기 말 대멸종까지. 연대는 근삿값이며 지도는 현재 지형입니다.", "question": "", "anchors": ["캄브리아기의 동물 다양화"]},
{"id": "triassic", "start": -251998050, "end": -200998051, "title": "트라이아스기", "focus": -229998050, "window": 20000000, "summary": "대멸종 이후 생태계가 재편되고 초기 공룡이 등장합니다. 표시는 현재의 대표 화석 발견지입니다.", "question": "", "anchors": ["초기 공룡의 등장", "트라이아스기 말 대멸종"]},
{"id": "jurassic", "start": -200998050, "end": -144998051, "title": "쥐라기", "focus": -149998050, "window": 5000000, "summary": "대형 공룡과 초기 새의 화석을 만나는 시기입니다. 현재의 대륙 모양은 당시와 다릅니다.", "question": "", "anchors": ["스테고사우루스의 시대", "시조새의 시대"]},
{"id": "cretaceous", "start": -144998050, "end": -65998051, "title": "백악기", "focus": -67998050, "window": 5000000, "summary": "티라노사우루스가 살던 시대와 비조류 공룡의 멸종을 살펴봅니다.", "question": "", "anchors": ["티라노사우루스의 시대"]},
{"id": "cenozoic", "start": -65998050, "end": -2998051, "title": "신생대", "focus": -65998050, "window": 1000000, "summary": "충돌과 대멸종 뒤에도 새는 살아남았습니다. 새는 오늘날까지 이어진 공룡 계통입니다.", "question": "", "anchors": ["칙술루브 충돌과 비조류 공룡 멸종"]},
{"id": "humans", "start": -2998050, "end": -12001, "title": "초기 인류", "focus": -298050, "window": 100000, "summary": "석기와 현생 인류, 동굴 그림의 흔적을 따라갑니다. 한 지점이 인류 전체의 기원을 뜻하지 않습니다.", "question": "", "anchors": ["올도완 석기 전통", "호모 사피엔스의 등장", "쇼베 동굴의 그림"]},
{"id": "prehistory", "start": -12000, "end": -3501, "title": "농경과 선사 사회", "focus": -9600, "window": 2500, "summary": "정착과 의례, 농경 생활이 여러 지역에서 서로 다른 속도로 발전했습니다.", "question": "", "anchors": ["괴베클리 테페의 기념 건축", "차탈회위크의 정착 사회"]},
 {id:'cities',start:-3500,end:-1201,title:'도시·문자·초기 국가',focus:-2500,window:250,
  summary:'농업 생산과 교역이 확대되면서 도시와 왕권, 세금과 기록의 체계가 등장합니다. 메소포타미아·이집트·인더스·중국뿐 아니라 안데스의 초기 도시도 함께 살펴봅니다.',
  question:'도시를 운영하려면 어떤 기술과 권력이 필요했을까요?',
  anchors:['우루크의 도시 성장','초기 이집트 왕국의 통합','성숙기 인더스 도시 문명','상 왕조의 성립']},
 {id:'classical',start:-1200,end:-1,title:'사상과 고대 제국',focus:-500,window:100,
  summary:'여러 지역에서 철기와 교역망이 확대되고 큰 국가들이 등장합니다. 페르시아·그리스·로마·인도·중국을 비교하며 법과 시민권, 종교·철학이 통치와 만나는 방식을 살펴봅니다.',
  question:'큰 나라들은 서로 다른 사람들을 어떻게 통합했을까요?',
  anchors:['키루스의 바빌론 정복','클레이스테네스의 아테네 개혁','아소카의 칙령 확산','진의 중국 통일']},
 {id:'networks',start:1,end:599,title:'제국과 종교의 교류',focus:330,window:50,
  summary:'로마·한·쿠샨·악숨 등은 육로와 바다로 이어졌습니다. 상품뿐 아니라 종교와 지식, 질병도 이동했고 왕조의 분열 이후에도 교류는 이어졌습니다.',
  question:'국가가 바뀌어도 교역과 종교는 어떻게 이어졌을까요?',
  anchors:['쿠샨 제국의 교역망','후한 멸망과 삼국시대','밀라노 합의와 종교 관용','악숨의 기독교 수용']},
 {id:'connections',start:600,end:999,title:'확장되는 교역과 문화권',focus:750,window:50,
  summary:'당과 이슬람 왕조, 동로마·프랑크의 정치 질서가 형성됩니다. 동아프리카·인도양·동남아 교역과 불교·이슬람·기독교의 이동을 함께 읽습니다.',
  question:'항구와 수도는 어떤 지식과 문화를 연결했을까요?',
  anchors:['당나라 성립','히즈라: 메디나 이주','스리비자야의 비문 기록','바그다드 건설']},
 {id:'medieval',start:1000,end:1399,title:'지역 세계와 대륙 간 연결',focus:1250,window:50,
  summary:'송의 상업과 기술, 인도양의 항구들, 아프리카의 교역 국가, 아메리카의 도시가 각각 발전합니다. 몽골의 정복은 큰 파괴와 함께 유라시아의 교류 경로를 바꾸었습니다.',
  question:'교역망의 확대는 번영과 위험을 어떻게 함께 키웠을까요?',
  anchors:['송의 교자 발행 관리','그레이트 짐바브웨의 성장','칭기즈 칸과 몽골 통합','만사 무사의 메카 순례']},
 {id:'oceans',start:1400,end:1699,title:'바다로 연결되는 세계',focus:1520,window:50,
  summary:'기존 교역망에 대양 항로가 더해지고 인쇄와 종교 개혁이 지식·권력을 바꿉니다. 이 연결은 정복·강제 노동·감염병과 함께 원주민 사회에 큰 피해도 남겼습니다.',
  question:'같은 교역의 확대가 누구에게는 기회이고 누구에게는 위기였을까요?',
  anchors:['정화의 대항해','구텐베르크 성서 인쇄','콜럼버스의 아메리카 도달','마닐라 갈레온 교역의 시작']},
 {id:'revolutions',start:1700,end:1849,title:'혁명·권리·산업의 변화',focus:1789,window:15,
  summary:'계몽사상과 정치 혁명은 통치와 권리의 의미를 바꾸고, 기계 생산은 노동과 생활을 재편합니다. 대서양의 독립 운동과 노예제, 아시아의 제국을 같은 시간축에서 비교합니다.',
  question:'자유와 권리는 실제로 누구에게 적용되었을까요?',
  anchors:['와트의 증기기관 특허','프랑스 혁명','아이티 혁명','영국 노예무역 폐지법']},
 {id:'empires',start:1850,end:1913,title:'산업·제국·대중사회',focus:1870,window:15,
  summary:'철도·전신·공장과 국제 시장이 연결을 촘촘하게 만듭니다. 식민 팽창에 대한 저항과 국가 개혁, 노동·여성의 권리 요구도 각지에서 전개됩니다.',
  question:'기술 발전의 이익과 부담은 어떻게 나뉘었을까요?',
  anchors:['인도 대반란','메이지 유신','베를린 회의','아드와 전투']},
 {id:'worldwars',start:1914,end:1945,title:'세계대전과 대중정치',focus:1939,window:5,
  summary:'총력전과 제국의 붕괴, 경제 위기, 독재와 식민 지배가 얽히는 시기입니다. 전장의 변화와 민간인의 삶, 학살·강제 이주·감염병의 피해를 함께 살펴봅니다.',
  question:'전쟁과 경제 위기는 평범한 사람의 삶을 어떻게 바꾸었을까요?',
  anchors:['제1차 세계대전','1918 인플루엔자 팬데믹','대공황','홀로코스트의 조직적 대량학살']},
 {id:'coldwar',start:1946,end:1991,title:'탈식민·냉전·사회운동',focus:1960,window:15,
  summary:'많은 식민지가 독립하는 동안 미국과 소련의 경쟁은 전쟁·원조·과학에 영향을 줍니다. 비동맹과 민권·민주화 운동은 그 사이에서 다른 미래를 모색했습니다.',
  question:'독립한 국가와 시민들은 어떤 선택지를 만들었을까요?',
  anchors:['인도·파키스탄 분리 독립','반둥 회의','비동맹운동 첫 정상회의','미국 민권운동']},
 {id:'present',start:1992,end:2026,title:'디지털 연결과 공동의 과제',focus:2012,window:15,
  summary:'인터넷과 대중문화의 이동은 경험을 공유하는 범위를 넓혔습니다. 동시에 불평등·기후·감염병 문제는 국경을 넘는 협력의 필요성을 드러냅니다. 최근 사건은 선별적으로 수록했습니다.',
  question:'연결이 늘어날수록 함께 해결해야 할 문제는 무엇일까요?',
  anchors:['웹 소프트웨어 공개','파리 기후협정 채택','WHO, 코로나19 팬데믹 평가','한강 노벨문학상 수상']}
];
export const eraFor = year => eras.find(era => year >= era.start && year <= era.end);
// 인과관계를 단정하는 선이 아니라, 비교하며 읽을 수 있는 주제별 읽기 순서입니다.
export const readingPaths = [
 {title:'러시아·우크라이나 전쟁',titles:['크림반도 병합 시도와 유엔 결의','러시아의 우크라이나 전면 침공','부차 민간인 살해 조사','흑해 곡물 협정 체결','우크라이나의 헤르손 시 탈환','카호우카 댐 파괴와 홍수','흑해 곡물 협정 종료','우크라이나 전면 침공 3년','키이우·하르키우의 12월 공습 피해']},
 {title:'이란 핵합의와 군사 충돌',titles:['이란 핵합의와 안보리 승인','미국의 이란 핵합의 탈퇴','이란의 이스라엘 직접 공격','이스라엘의 이란 보복 공격','이스라엘의 이란 공격과 나탄즈 피해','미국의 이란 핵시설 공습','미국·이스라엘의 이란 공동 공격','쿠웨이트 슈아이바항 드론 공격']},
 {title:'AI가 바꾼 인터넷',titles:['테이 챗봇의 운영 중단','이루다 챗봇의 개인정보·차별 논란','ChatGPT 공개','AI 교황 패딩 이미지의 확산','펜타곤 폭발 가짜 이미지','제미나이 인물 이미지 생성 중단','한국 딥페이크 성범죄 공론화','지브리풍 AI 이미지 유행','이탈리안 브레인롯 밈']},
 {title:'한국 인터넷방송과 신뢰',titles:['한국 유튜브 뒷광고 논란','가짜사나이의 흥행과 공개 중단','인터넷방송 시청자 수 조작 판결','BJ 코인 선투자·홍보 논란','트위치의 한국 사업 종료','쯔양 협박 사건 관련 유튜버 기소','쯔양 협박 사건 구제역 유죄 확정']},
 {title:'공룡과 생명의 역사',titles:['캄브리아기의 동물 다양화','페름기 말 대멸종','초기 공룡의 등장','트라이아스기 말 대멸종','스테고사우루스의 시대','시조새의 시대','티라노사우루스의 시대','칙술루브 충돌과 비조류 공룡 멸종','호모 사피엔스의 등장']},
 {title:'인터넷에서 함께 본 장면',titles:['릭롤링의 확산','냥캣의 확산','도지 밈의 확산','아이스버킷 챌린지','드레스 색 논쟁','마네킹 챌린지','아기상어의 글로벌 바이럴','무뎅의 인터넷 인기']},
 {title:'기록하는 기술',titles:['메소포타미아의 초기 문자 기록','상의 갑골문 기록','채륜의 제지법 보고','돈황 《금강경》 인쇄','직지 금속활자 인쇄','구텐베르크 성서 인쇄','웹 소프트웨어 공개']},
 {title:'법과 통치의 변화',titles:['함무라비 법전','로마의 12표법','유스티니아누스의 로마법 편찬','마그나 카르타 승인','명예혁명과 권리장전','세계인권선언']},
 {title:'중국의 통합과 재편',titles:['진의 중국 통일','한 왕조 성립','후한 멸망과 삼국시대','수의 중국 재통일','당나라 성립','송나라 건국','쿠빌라이의 원 국호 선포','명나라 건국']},
 {title:'인도양과 해상 교역',titles:['악숨의 홍해 교역','스리비자야의 비문 기록','스와힐리 해안 도시들의 성장','촐라 왕조의 동남아시아 원정','정화의 대항해','바스쿠 다가마의 인도 항로','포르투갈의 말라카 점령']},
 {title:'서아프리카의 교역 국가',titles:['가나 왕국의 사하라 교역','말리 제국의 성장','만사 무사의 메카 순례','팀북투의 학술·교역 중심지 성장','송가이의 팀북투 정복','모로코의 송가이 침공']},
 {title:'안데스 사회의 변화',titles:['카랄의 도시 사회','차빈 의례 중심지 성장','모체 사회의 성장','티와나쿠의 안데스 도시 성장','파차쿠티와 잉카의 팽창','스페인의 잉카 정복','투팍 아마루 2세의 봉기','페루 독립 선언']},
 {title:'제국과 종교',titles:['아소카의 칙령 확산','밀라노 합의와 종교 관용','히즈라: 메디나 이주','아바스 왕조 성립','동서 교회의 분열','루터의 95개조 반박문','트리엔트 공의회']},
 {title:'자유와 시민권',titles:['미국 독립선언 채택','프랑스 혁명','아이티 독립','영국 노예제 폐지법','세네카폴스 여성 권리 대회','미국 민권운동','남아프리카공화국 민주 선거']},
 {title:'정복과 탈식민',titles:['인도 대반란','베를린 회의','아드와 전투','간디의 소금 행진','인도·파키스탄 분리 독립','반둥 회의','아프리카의 해','비동맹운동 첫 정상회의']},
 {title:'질병과 사회의 대응',titles:['아테네 역병','유스티니아누스 역병','흑사병의 유럽 확산','제너의 천연두 백신','브로드가 콜레라와 존 스노','천연두 박멸 선언','WHO, 코로나19 팬데믹 평가']},
 {title:'한반도의 국가와 문화',titles:['고구려 건국의 전통적 연대','고구려의 불교 수용','발해 건국','고려 건국','고려의 후삼국 통일','고려 팔만대장경 판각','훈민정음 창제','한국의 광복','6월 민주항쟁']}
];

export function timelineBounds(year, focused = false) {
  const era = focused ? eraFor(year) : null;
  return era ? [era.start, era.end] : domainBounds(year);
}
export function parallelEvents(all, selected, limit = 3) {
  // 같은 무렵의 사건 중 서로 떨어진 장소를 먼저 골라 동시대 비교를 돕습니다.
  const candidates = all.filter(e => !e.unmapped && !selected.unmapped && e.id !== selected.id && e.start <= advanceYear(selected.end, 3) && e.end >= advanceYear(selected.start, -3))
    .sort((a,b) => yearDistance(a.start, selected.start) - yearDistance(b.start, selected.start));
  const chosen = [], locations = [selected];
  for (const e of candidates) {
    if (locations.some(p => Math.hypot(p.lon - e.lon, p.lat - e.lat) < 10)) continue;
    chosen.push(e); locations.push(e);
    if (chosen.length === limit) break;
  }
  return chosen;
}

// Work is bounded by events + screen buckets, never by the number of years.
export function densityBuckets(events, start, end, size = 512) {
 size = Math.max(1, Math.min(2048, Math.round(size)));
 const changes = new Int32Array(size + 1), counts = new Int32Array(size);
 const first = yearIndex(start), span = Math.max(1, yearIndex(end) - first);
 const bin = year => Math.max(0, Math.min(size - 1, Math.floor((yearIndex(year)-first)/span*size)));
 for (const e of events) {
  if (e.end < start || e.start > end) continue;
  changes[bin(e.start)]++; changes[bin(e.end)+1]--;
 }
 let n = 0;
 for (let i=0;i<size;i++) {n += changes[i]; counts[i]=n;}
 return counts;
}

// Fixed segments do not slide underneath the pointer while the year thumb moves.
export function segmentedBounds(year, window = 5, scale = 'auto') {
 if (scale === 'all') return domainBounds(year);
 if (scale === 'era') {
  // Modern teaching chapters are short; keep them on one shared overview.
  if (year >= 1700) return [1700, MAX_YEAR];
  return timelineBounds(year,true);
 }
 const [min,max] = domainBounds(year), first=yearIndex(min), last=yearIndex(max);
 const steps = isDeepTime(year) ? [1000000,10000000,50000000,100000000] : [5,20,50,100,200,500,1000,5000];
 const span = scale === 'auto' ? (steps.find(n=>n>=Math.max(200,window*2+1)) || steps.at(-1)) : Number(scale);
 if (!Number.isFinite(span) || span < 2) return domainBounds(year);
 const start = Math.floor(yearIndex(year)/span)*span;
 return [indexYear(Math.max(first,start)),indexYear(Math.min(last,start+span-1))];
}

// Comparison is chronological, never an inferred causal relationship.
export function comparisonScene(all, selected, limit = 3) {
 if (!selected) return {peers: [], next: null};
 const distance = (a,b) => {
  const rad = Math.PI/180, lat = (b.lat-a.lat)*rad, lon = (b.lon-a.lon)*rad;
  const h = Math.sin(lat/2)**2 + Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin(lon/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
 };
 const pool = all.filter(e => e.id !== selected.id && isDeepTime(e.start) === isDeepTime(selected.start));
 const gap = e => Math.max(0,yearIndex(e.start)-yearIndex(selected.end),yearIndex(selected.start)-yearIndex(e.end));
 const tolerance = isDeepTime(selected.start) ? 0 : 3;
 const candidates = pool.filter(e => gap(e)<=tolerance && (selected.unmapped || (!e.unmapped && distance(e,selected)>=1000)))
  .sort((a,b)=>gap(a)-gap(b) || yearDistance(a.start,selected.start)-yearDistance(b.start,selected.start) || String(a.id).localeCompare(String(b.id)));
 const peers=[];
 for(const e of candidates){
  if(!selected.unmapped && peers.some(p=>distance(p.event,e)<1000))continue;
  const start=Math.max(e.start,selected.start),end=Math.min(e.end,selected.end);
  peers.push({event:e, overlap:start<=end, timing:start<=end ? `${intervalLabel(start,end)}에 겹침` : `${ageLabel(gap(e))} 간격`, sameTopic:e.category===selected.category});
  if(peers.length>=limit)break;
 }
 const next=pool.filter(e=>e.start>selected.start).sort((a,b)=>a.start-b.start || String(a.id).localeCompare(String(b.id)))[0] || null;
 return {peers,next};
}
