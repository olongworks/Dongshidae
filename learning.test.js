import {test} from 'node:test';
import assert from 'node:assert/strict';
import {events, categories, nearby, dateLabel, matchesCategory, matchesTopic, topicCatalog} from './events.js';
import {MIN_YEAR,MAX_YEAR,advanceYear,yearIndex,indexYear,yearDistance,parseYearHash,HUMAN_MIN,segmentedBounds,densityBuckets,domainBounds,yearLabel,eras,readingPaths,eraFor,intervalLabel} from './learning.js';
test('0년 없이 기원전과 서기를 이동하고 공유 링크를 복원한다',()=>{
 assert.equal(advanceYear(-1,1),1);assert.equal(advanceYear(1,-1),-1);
 assert.equal(advanceYear(-5,10),6);assert.equal(yearDistance(-1,1),1);
 for(let i=yearIndex(HUMAN_MIN);i<=yearIndex(MAX_YEAR);i++){assert.notEqual(indexYear(i),0);assert.equal(yearIndex(indexYear(i)),i);assert(eraFor(indexYear(i)));}
 assert.deepEqual(parseYearHash('#-500-390'),{year:-500,id:'390'});
 assert.deepEqual(parseYearHash('#1968-19'),{year:1968,id:'19'});
 for(const hash of ['#0','#-540998051','#2027','#oops','#--5'])assert.equal(parseYearHash(hash),null);
 assert.equal(intervalLabel(-2,2),'기원전 2–서기 2');
 assert.equal(dateLabel({start:-500,end:-500,approximate:true}),'약 기원전 500');
});
test('913개 사건과 기존 저장 ID, 시대 및 학습 연결의 무결성',()=>{
 assert.equal(events.length,913);assert.equal(new Set(events.map(e=>e.id)).size,913);assert.equal(new Set(events.map(e=>e.title)).size,913);
 assert.equal(events[19].title,'아폴로 11호 달 착륙');assert.equal(events[359].title,'튀르키예·시리아 지진');
 for(const e of events){assert(categories[e.category]);assert(e.start&&e.end);assert(e.start<=e.end);assert(e.start>=MIN_YEAR&&e.end<=MAX_YEAR);if(e.unmapped){assert.equal(e.lon,null);assert.equal(e.lat,null);}else{assert(Math.abs(e.lon)<=180&&Number.isFinite(e.lon));assert(e.lat>=-60&&e.lat<=85);}assert(e.summary&&e.source&&e.url);assert.equal(new URL(e.url).protocol,'https:');}
 const titles=new Set(events.map(e=>e.title));
 for(const title of [...eras.flatMap(e=>e.anchors),...readingPaths.flatMap(p=>p.titles)])assert(titles.has(title),title);
 for(const era of eras){assert(events.some(e=>e.start>=era.start&&e.start<=era.end));assert(nearby(era.focus,era.window).length);}
 for(const path of readingPaths){const dates=path.titles.map(t=>events.find(e=>e.title===t).start);assert.deepEqual(dates,[...dates].sort((a,b)=>a-b),path.title);}
});
test('범위와 필터는 기원전 및 서기 경계에서도 같은 의미를 갖는다',()=>{
 for(const year of [-3500,-2500,-500,-1,1,330,1250,1968,2026]){
  for(const category of ['all',...Object.keys(categories)]){
   const result=nearby(year,50,category);
   assert(result.every(e=>matchesCategory(e,category)&&yearIndex(e.start)<=yearIndex(year)+50&&yearIndex(e.end)>=yearIndex(year)-50));
  }
 }
});

test('시대 확대는 해당 시대만, 동시대 비교는 서로 다른 장소를 고른다', async()=>{
 const {timelineBounds,parallelEvents}=await import('./learning.js');
 assert.deepEqual(timelineBounds(-500,true),[-1200,-1]);
 assert.deepEqual(timelineBounds(2026,true),[1992,2026]);
 assert.deepEqual(timelineBounds(2026,false),[HUMAN_MIN,MAX_YEAR]);
 const selected={id:'s',start:100,end:100,lon:0,lat:0};
 const nearbyPlace={id:'near',start:100,end:100,lon:1,lat:1};
 const far={id:'far',start:102,end:102,lon:50,lat:30};
 const sameFar={id:'same',start:103,end:103,lon:51,lat:31};
 const unrelated={id:'late',start:150,end:150,lon:-50,lat:20};
 assert.deepEqual(parallelEvents([selected,nearbyPlace,far,sameFar,unrelated],selected).map(e=>e.id),['far']);
});

test('deep time is bounded, geological ages are readable, and era boundaries have no gaps',()=>{
 assert.equal(yearLabel(-229998050),'2.3억 년 전');
 assert.deepEqual(domainBounds(-229998050),[MIN_YEAR,HUMAN_MIN-1]);
 for(let i=0;i<eras.length;i++) {
  const e=eras[i]; assert.equal(eraFor(e.start),e); assert.equal(eraFor(e.end),e);
  if(i) assert.equal(advanceYear(eras[i-1].end,1),e.start);
 }
 const bins=densityBuckets(events,MIN_YEAR,MAX_YEAR);
 assert.equal(bins.length,512); assert(bins.some(n=>n>0));
 const tiny=densityBuckets([{start:10,end:10},{start:11,end:12},{start:30,end:40}],10,12,3);
 assert.deepEqual([...tiny],[1,1,1]);

});

test('expanded facets retain original IDs, distinguish evidence and never invent online coordinates',()=>{
 assert.equal(events.filter(e=>e.category==='viral').length,60);
 assert.equal(events.filter(e=>e.category==='nature').length,31);
 assert(matchesCategory(events[272],'viral')); assert(matchesCategory(events[272],'culture'));
 const newest=events.slice(822);
 for(const e of newest) {
  assert(e.topics?.length); assert(e.evidence);
  assert(e.topics.every(t=>Object.values(topicCatalog).some(c=>t in c)),e.title);
  if(e.unmapped) {assert.equal(e.lon,null);assert.equal(e.lat,null);}
  if(e.taxon) {assert(e.bodyLength>0);assert(e.locationKind);}
 }
 assert.equal(events.find(e=>e.title.startsWith('엡스타인')).evidence,'기소 (당시)');
 for(const title of ['피자게이트 허위 음모론과 총격','5G·코로나19 허위 연관설']) assert(events.find(e=>e.title===title).evidence.includes('허위'));
 assert.equal(events.filter(e=>matchesTopic(e,'ukraine')).length,9);
 assert.equal(events.filter(e=>matchesTopic(e,'iran')).length,8);
 assert.equal(dateLabel(events.find(e=>e.title==='미국·이스라엘의 이란 공동 공격')),'2026.02.28');
 assert(events.filter(e=>e.asOf).every(e=>e.asOf<='2026-12-03'));
});

test('ongoing conflict remains visible through the verified boundary without a false end date',()=>{
 const invasion=events.find(e=>e.title==='러시아의 우크라이나 전면 침공');
 assert(nearby(2026,0,'war').includes(invasion));
 assert.equal(dateLabel(invasion),'2022–진행 중');
 assert.equal(invasion.asOf,'2026-12-02');
 for(const e of events) for(const ref of e.extraSources || []) assert.equal(new URL(ref.url).protocol,'https:');
});

test('시간축은 고정 구간으로 나뉘고 연대 경계 안에 머문다',()=>{
 assert.deepEqual(segmentedBounds(2012,5),[2000,2026]);
 assert.deepEqual(segmentedBounds(2024,5),[2000,2026]);
 assert.deepEqual(segmentedBounds(2012,5,'5'),[2010,2014]);
 assert.deepEqual(segmentedBounds(2014,5,'5'),[2010,2014]);
 assert.deepEqual(segmentedBounds(2015,5,'5'),[2015,2019]);
 assert.deepEqual(segmentedBounds(2012,15),[2000,2026]);
 for(const year of [MIN_YEAR,-200000000,-12001,-12000,-500,-1,1,2012,2026]){
  for(const scale of ['auto','era','all']){
   const [start,end]=segmentedBounds(year,5,scale),[min,max]=domainBounds(year);
   assert(start<=year && end>=year);assert(start>=min && end<=max);
   assert.notEqual(start,0);assert.notEqual(end,0);assert(end>start);
  }
 }
 assert.deepEqual(segmentedBounds(1864,100,'era'),[1700,2026]);
 assert.deepEqual(segmentedBounds(1864,5),[1800,1999]);
 assert.deepEqual(segmentedBounds(1864,100),[1500,1999]);
 assert.deepEqual(segmentedBounds(2012,5,'all'),domainBounds(2012));
});

test('동시대 비교는 연대·지역을 구분하고 자료가 없는 비교를 만들지 않는다',async()=>{
 const {comparisonScene}=await import('./learning.js');
 const selected={id:'s',start:1900,end:1905,lon:0,lat:0,category:'war'};
 const make=(id,start,end,lon,extra={})=>({id,start,end,lon,lat:0,category:'culture',...extra});
 const all=[selected,make('near',1900,1900,1),make('overlap',1901,1903,50),make('same-place',1902,1902,51),make('close-time',1908,1908,100),make('too-late',1909,1909,-100),make('online',1900,1900,-50,{unmapped:true})];
 const scene=comparisonScene(all,selected);
 assert.deepEqual(scene.peers.map(p=>p.event.id),['overlap','close-time']);
 assert.equal(scene.peers[0].overlap,true);assert.equal(scene.peers[1].overlap,false);
 assert.equal(scene.peers[1].timing,'3년 간격');assert.equal(scene.next.id,'overlap');
 assert.deepEqual(comparisonScene([selected],selected),{peers:[],next:null});
 assert.deepEqual(comparisonScene(all,null),{peers:[],next:null});
 const dateline=make('dateline',1900,1900,179),neighbor=make('neighbor',1900,1900,-179);
 assert.equal(comparisonScene([dateline,neighbor],dateline).peers.length,0);
 for(const event of events){
  const result=comparisonScene(events,event);
  assert(result.peers.length<=3);assert(!result.next || result.next.start>event.start);
  assert(result.peers.every(p=>p.event.id!==event.id));
 }
});
