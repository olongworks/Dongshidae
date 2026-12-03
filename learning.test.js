import {test} from 'node:test';
import assert from 'node:assert/strict';
import {events, categories, nearby, dateLabel} from './events.js';
import {MIN_YEAR,MAX_YEAR,advanceYear,yearIndex,indexYear,yearDistance,parseYearHash,eras,readingPaths,eraFor,intervalLabel} from './learning.js';
test('0년 없이 기원전과 서기를 이동하고 공유 링크를 복원한다',()=>{
 assert.equal(advanceYear(-1,1),1);assert.equal(advanceYear(1,-1),-1);
 assert.equal(advanceYear(-5,10),6);assert.equal(yearDistance(-1,1),1);
 for(let i=yearIndex(MIN_YEAR);i<=yearIndex(MAX_YEAR);i++){assert.notEqual(indexYear(i),0);assert.equal(yearIndex(indexYear(i)),i);assert(eraFor(indexYear(i)));}
 assert.deepEqual(parseYearHash('#-500-390'),{year:-500,id:'390'});
 assert.deepEqual(parseYearHash('#1968-19'),{year:1968,id:'19'});
 for(const hash of ['#0','#-3501','#2027','#oops','#--5'])assert.equal(parseYearHash(hash),null);
 assert.equal(intervalLabel(-2,2),'기원전 2–서기 2');
 assert.equal(dateLabel({start:-500,end:-500,approximate:true}),'약 기원전 500');
});
test('800개 사건과 기존 저장 ID, 시대 및 학습 연결의 무결성',()=>{
 assert.equal(events.length,800);assert.equal(new Set(events.map(e=>e.id)).size,800);assert.equal(new Set(events.map(e=>e.title)).size,800);
 assert.equal(events[19].title,'아폴로 11호 달 착륙');assert.equal(events[359].title,'튀르키예·시리아 지진');
 for(const e of events){assert(categories[e.category]);assert(e.start&&e.end);assert(e.start<=e.end);assert(e.start>=MIN_YEAR&&e.end<=MAX_YEAR);assert(Math.abs(e.lon)<=180&&Number.isFinite(e.lon));assert(e.lat>=-60&&e.lat<=85);assert(e.summary&&e.source&&e.url);assert.equal(new URL(e.url).protocol,'https:');}
 const titles=new Set(events.map(e=>e.title));
 for(const title of [...eras.flatMap(e=>e.anchors),...readingPaths.flatMap(p=>p.titles)])assert(titles.has(title),title);
 for(const era of eras){assert(events.some(e=>e.start>=era.start&&e.start<=era.end));assert(nearby(era.focus,era.window).length);}
 for(const path of readingPaths){const dates=path.titles.map(t=>events.find(e=>e.title===t).start);assert.deepEqual(dates,[...dates].sort((a,b)=>a-b),path.title);}
});
test('범위와 필터는 기원전 및 서기 경계에서도 같은 의미를 갖는다',()=>{
 for(const year of [-3500,-2500,-500,-1,1,330,1250,1968,2026]){
  for(const category of ['all',...Object.keys(categories)]){
   const result=nearby(year,50,category);
   assert(result.every(e=>(category==='all'||e.category===category)&&yearIndex(e.start)<=yearIndex(year)+50&&yearIndex(e.end)>=yearIndex(year)-50));
  }
 }
});

test('시대 확대는 해당 시대만, 동시대 비교는 서로 다른 장소를 고른다', async()=>{
 const {timelineBounds,parallelEvents}=await import('./learning.js');
 assert.deepEqual(timelineBounds(-500,true),[-1200,-1]);
 assert.deepEqual(timelineBounds(2026,true),[1992,2026]);
 assert.deepEqual(timelineBounds(2026,false),[MIN_YEAR,MAX_YEAR]);
 const selected={id:'s',start:100,end:100,lon:0,lat:0};
 const nearbyPlace={id:'near',start:100,end:100,lon:1,lat:1};
 const far={id:'far',start:102,end:102,lon:50,lat:30};
 const sameFar={id:'same',start:103,end:103,lon:51,lat:31};
 const unrelated={id:'late',start:150,end:150,lon:-50,lat:20};
 assert.deepEqual(parallelEvents([selected,nearbyPlace,far,sameFar,unrelated],selected).map(e=>e.id),['far']);
});
