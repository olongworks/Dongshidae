import vm from 'node:vm';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const data=await import('./events.js'),learning=await import('./learning.js'),journal=await import('./journal.js'),game=await import('./game.js');
const app=readFileSync(new URL('./app.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
const elementMap=new Map(),all=[];
const context2d=new Proxy({getImageData:()=>({data:new Uint8ClampedArray(2160*960*4)}),measureText:s=>({width:s.length*7})},{get:(o,k)=>k in o?o[k]:()=>{}});
class El {
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.style={setProperty(){}};this.attrs={};this.dataset={};this.className='';this.value='';this.clientWidth=1080;this.clientHeight=480;this.offsetWidth=100;this.offsetHeight=30;this.handlers={};this.classList={toggle:(n,on)=>{let names=new Set(this.className.split(' '));on?names.add(n):names.delete(n);this.className=[...names].join(' ');},add:n=>{},remove:n=>{}};all.push(this);}
 append(...items){this.children.push(...items.flatMap(e=>e?.tagName==='FRAGMENT'?e.children:[e]));} replaceChildren(...items){this.children=[];this.append(...items);} setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return this.attrs[k];} addEventListener(k,f){this.handlers[k]=f;} getContext(){return context2d;} getBoundingClientRect(){return {left:0,top:0,width:this.clientWidth,height:this.clientHeight};} cloneNode(){let e=new El(this.tagName);e.className=this.className;e.attrs={...this.attrs};e.children=[...this.children];return e;} focus(){} scrollIntoView(){if(!elementMap.get('#search-results')?.children.includes(this))throw Error('Unexpected page scroll');} close(){} showModal(){} setPointerCapture(){} closest(){return null;}
}
const get=s=>{if(!elementMap.has(s))elementMap.set(s,new El());return elementMap.get(s);};
const document={body:new El(),hidden:false,querySelector:get,querySelectorAll:s=>s==='[data-era]'?all.filter(e=>e.dataset.era):s==='.filters button'?get('.filters').children:[],createElement:t=>new El(t),createElementNS:(_,t)=>new El(t),createTextNode:t=>({textContent:t}),createDocumentFragment:()=>new El('fragment'),addEventListener(){}};
const frames=[],handlers={};
const sandbox={...data,...learning,...journal,...game,document,window:{devicePixelRatio:1,addEventListener:(k,f)=>handlers[k]=f},devicePixelRatio:1,localStorage:{getItem:()=>null,setItem(){}},location:{hash:'#-500-412'},history:{replaceState(){}},console,requestAnimationFrame:f=>(frames.push(f),frames.length),cancelAnimationFrame(){},setTimeout,clearTimeout,Path2D:class{moveTo(){}arc(){}},fetch:async()=>({ok:true,json:async()=>({features:[]})})};
vm.createContext(sandbox);vm.runInContext(app,sandbox);
await new Promise(r=>setTimeout(r,0));while(frames.length)frames.shift()();
assert.equal(vm.runInContext('state.year',sandbox),-500);
assert(get('#big-year').textContent.includes('기원전'));
assert.equal(get('#era-nav').children.length,18);
assert.equal(get('.filters').children.length,9);
for(const era of learning.eras){const b=get('#era-nav').children.find(b=>b.dataset.era===era.id);b.onclick();assert.equal(vm.runInContext('state.year',sandbox),era.focus);assert.equal(get('#era-title').textContent,era.title);assert(get('#events').children.length>0);}
vm.runInContext('setYear(-1)',sandbox);handlers.keydown({target:{closest:()=>null},key:'ArrowRight',preventDefault(){}});assert.equal(vm.runInContext('state.year',sandbox),1);
handlers.keydown({target:{closest:()=>null},key:'ArrowLeft',preventDefault(){}});assert.equal(vm.runInContext('state.year',sandbox),-1);
get('#year').value=0;get('#year').oninput();while(frames.length)frames.shift()();assert.equal(vm.runInContext('state.year',sandbox),-1);
get('#year').value=1;get('#year').oninput();while(frames.length)frames.shift()();assert.equal(vm.runInContext('state.year',sandbox),1);
vm.runInContext("state.category='all'; jumpTo(events.find(e=>e.title==='함무라비 법전'))",sandbox);
assert(get('#detail').children.some(e=>e.className.includes('learning-context')));
const crosses=get('#markers').children.filter(e=>e.className==='selection-crosshair');assert.equal(crosses.length,1);
get('#search-input').value='기원전 500';vm.runInContext('runSearch()',sandbox);assert(vm.runInContext('hits.length',sandbox)>0);
console.log('PASS: app initialization, eras, categories, BCE navigation, selected marker, search');
// Every guided path can be followed without losing its order or ending outside the path.
for(let i=0;i<learning.readingPaths.length;i++){
 get('#tour-select').onchange({target:{value:String(i)}});get('#tour-start').onclick();
 const path=learning.readingPaths[i];
 for(let j=0;j<path.titles.length;j++){
  assert.equal(vm.runInContext('events.find(e=>e.id===state.selected).title',sandbox),path.titles[j]);
  assert.equal(get('#tour-prev').disabled,j===0);
  assert.equal(get('#tour-next').disabled,j===path.titles.length-1);
  if(j<path.titles.length-1)get('#tour-next').onclick();
 }
}
vm.runInContext('setYear(-500)',sandbox);get('#timeline-focus').onclick();
assert.equal(Number(get('#year').min),learning.yearIndex(-1200));assert.equal(Number(get('#year').max),learning.yearIndex(-1));
assert.equal(vm.runInContext('yearAt(0)',sandbox),-1200);assert.equal(vm.runInContext('yearAt(1080)',sandbox),-1);
vm.runInContext('setYear(2026)',sandbox);assert.equal(Number(get('#year').min),1700);assert.equal(Number(get('#year').max),2026);
get('#timeline-focus').onclick();
assert.equal(Number(get('#year').min),learning.yearIndex(learning.segmentedBounds(2026,vm.runInContext('state.window',sandbox))[0]));
get('#timeline-scale').onchange({target:{value:'5'}});
vm.runInContext('setYear(2012)',sandbox);
assert.equal(Number(get('#year').min),2010);assert.equal(Number(get('#year').max),2014);
vm.runInContext('setYear(yearAt(1080))',sandbox);
assert.equal(Number(get('#year').min),2010);
get('#segment-next').onclick();assert.equal(vm.runInContext('state.year',sandbox),2015);
assert.equal(Number(get('#year').min),2015);
get('#segment-prev').onclick();assert.equal(vm.runInContext('state.year',sandbox),2014);
get('#timeline-scale').onchange({target:{value:'all'}});
assert.equal(Number(get('#year').min),learning.yearIndex(-12000));
assert.equal(get('#segment-prev').disabled,true);assert.equal(get('#segment-next').disabled,true);
get('#timeline-scale').onchange({target:{value:'auto'}});
console.log('PASS: all reading paths and timeline bounds');
get('.workspace').scrollIntoView=()=>{throw Error('Unexpected page scroll');};
vm.runInContext('state.zoom=3;state.x=150;state.y=40',sandbox);
get('#era-anchors').children[0].onclick();
assert.equal(vm.runInContext('state.zoom',sandbox),3);
assert.notEqual(vm.runInContext('state.x',sandbox),150);
get('#natural-mode').onclick();
assert.equal(vm.runInContext('isDeepTime(state.year)',sandbox),true);
assert(get('#big-year').textContent.includes('만 년 전'));
get('.filters').children.find(b=>b.dataset.category==='viral').onclick();

assert.equal(vm.runInContext('state.year',sandbox),2024);
assert.equal(get('#map-story').hidden,false);
const byClass = (root,name) => root.children.flatMap(e=>e && e.children ? [...(e.className===name?[e]:[]),...byClass(e,name)] : []);
assert(byClass(get('#map-story'),'signal-node').length>0);
const camera=vm.runInContext('JSON.stringify([state.x,state.y,state.zoom])',sandbox);
byClass(get('#map-story'),'signal-node')[0].onclick();
assert.equal(vm.runInContext('JSON.stringify([state.x,state.y,state.zoom])',sandbox),camera);
assert(get('#detail').children.length>0);
// Pagination swaps nodes without moving camera or selecting a different event.
const selectedBefore=vm.runInContext('state.selected',sandbox);
const nav=byClass(get('#map-story'),'story-nav')[0];
if(!nav.children.at(-1).disabled){
 nav.children.at(-1).onclick();
 assert.equal(vm.runInContext('state.selected',sandbox),selectedBefore);
 assert.equal(vm.runInContext('JSON.stringify([state.x,state.y,state.zoom])',sandbox),camera);
}
for(const category of ['viral','nature','war']) {
 get('.filters').children.find(b=>b.dataset.category===category).onclick();
 for(const topic of Object.keys(data.topicCatalog[category])) {
  const b=get('#topic-filters').children[Object.keys(data.topicCatalog[category]).indexOf(topic)];b.onclick();
  assert.equal(vm.runInContext('state.topic',sandbox),topic);
  assert(vm.runInContext('filtered().length',sandbox)>0,`${category}:${topic}`);
  assert(vm.runInContext('filtered().every(e=>matchesTopic(e,state.topic)&&matchesCategory(e,state.category))',sandbox));
 }
}
get('.filters').children.find(b=>b.dataset.category==='nature').onclick();
const sauropod=data.events.find(e=>e.taxon==='Diplodocus');
sandbox.targetEvent=sauropod;vm.runInContext('jumpTo(targetEvent)',sandbox);
assert(byClass(get('#map-story'),'fossil-card').length===1);
assert(byClass(get('#map-story'),'fossil-ruler').length===1);
assert.equal(vm.runInContext('state.selected',sandbox),sauropod.id);
for (const title of ['엡스타인 성착취 혐의 연방 기소','미국·이스라엘의 이란 공동 공격']) {
 sandbox.targetEvent=data.events.find(e=>e.title===title);vm.runInContext('jumpTo(targetEvent)',sandbox);
 assert.equal(vm.runInContext('state.selected',sandbox),sandbox.targetEvent.id);
 assert(byClass(get('#detail'),'evidence-badge').length===1);
}
// Page-fixed selection: only map position and zoom change; online records never project to 0,0.
vm.runInContext("state.category='viral';state.topic='all';state.year=2024;state.window=5;render()",sandbox);
const ids=vm.runInContext('filtered().filter(e=>e.unmapped).map(e=>e.id)',sandbox);
assert(ids.length>0);
const physical=vm.runInContext('currentList.filter(e=>!e.unmapped)',sandbox);
assert(physical.every(e=>Number.isFinite(e.lon)&&Number.isFinite(e.lat)));
// All icons must be complete 12x12 grids, no missing asset for added variants.
assert(vm.runInContext('Object.values(sprites).every(rows=>rows.length===12&&rows.every(row=>row.length===12))',sandbox));
assert(vm.runInContext('events.every(e=>sprites[iconOf(e)])',sandbox));
while(frames.length)frames.shift()();
console.log('PASS: map-only movement, paginated online space, every topic, fossil cards, evidence labels and pixel assets');

vm.runInContext("openLearningEvent(events.find(e=>e.title==='메이지 유신'))",sandbox);
assert.equal(byClass(get('#comparison'),'comparison-card').length,3);
assert.equal(byClass(get('#comparison'),'comparison-card comparison-primary').length,1);
byClass(get('#comparison'),'scene-overview')[0].onclick();
assert.equal(vm.runInContext('state.zoom',sandbox),1);
assert(get('#markers').children.some(e=>e.className.split(' ').includes('comparison-marker')));
const firstPeer=byClass(get('#comparison'),'comparison-actions')[0].children[0];
firstPeer.onclick();assert.notEqual(vm.runInContext('events.find(e=>e.id===state.selected).title',sandbox),'메이지 유신');
const beforeNext=vm.runInContext('state.year',sandbox);
byClass(get('#comparison'),'scene-next')[0].onclick();
assert(vm.runInContext('state.year',sandbox)>beforeNext);
const note=byClass(get('#comparison'),'journal-form')[0];
const notedId=vm.runInContext('state.selected',sandbox);
note.children[1].value='동시대의 지역별 차이를 비교했다';
note.onsubmit({preventDefault(){}});
assert(vm.runInContext('journal.some(item=>item.id===state.selected && item.note.includes("지역별"))',sandbox));
vm.runInContext('saveNote(state.selected,"")',sandbox);
vm.runInContext('renderComparison(null)',sandbox);
assert.equal(byClass(get('#comparison'),'comparison-empty').length,1);
console.log('PASS: comparison cards, geographic overview, peer selection, next scene and empty state');

// Five catches complete one album; duplicate clicks and reopening cannot award twice.
const fishingWrites=[];
sandbox.localStorage.setItem=(key,value)=>fishingWrites.push({key,value});
vm.runInContext('state.zoom=3;state.x=24;state.y=16',sandbox);
get('#fishing-start').onclick();
assert.equal(vm.runInContext('fishing.active',sandbox),true);
assert.equal(byClass(get('#fishing-water'),'time-light').length,3);
for(const era of vm.runInContext('fishingEras',sandbox)){
 sandbox.testEra=era;
 assert.equal(vm.runInContext('fishingDeck(testEra,[],()=>.5).length',sandbox),5);
 assert.equal(vm.runInContext('new Set(fishingDeck(testEra,[],()=>.5).map(e=>e.id)).size',sandbox),5);
}
const firstId=vm.runInContext('fishing.deck[0].id',sandbox);
sandbox.firstCatch=firstId;
vm.runInContext('catchMoment(firstCatch);catchMoment(firstCatch)',sandbox);
assert.equal(vm.runInContext('fishing.caught.length',sandbox),1);
assert.equal(vm.runInContext('fishing.seen.length',sandbox),1);
while(vm.runInContext('fishing.caught.length',sandbox)<5)byClass(get('#fishing-water'),'time-light')[0].onclick();
assert.equal(byClass(get('#fishing-water'),'time-light').length,0);
assert.equal(byClass(get('#fishing-album'),'fishing-slot filled').length,5);
assert.equal(vm.runInContext('fishing.albums.length',sandbox),1);
assert.equal(vm.runInContext('fishing.round',sandbox),1);
const persisted=JSON.parse(fishingWrites.at(-1).value);
assert.equal(persisted.seen.length,5);assert.equal(persisted.albums[0].ids.length,5);
vm.runInContext('closeFishing()',sandbox);
assert.equal(get('#fishing-water').hidden,true);assert.equal(vm.runInContext('state.zoom',sandbox),3);
get('#fishing-start').onclick();assert.equal(vm.runInContext('fishing.albums.length',sandbox),1);
byClass(get('#fishing-album'),'fishing-next')[0].onclick();
assert.equal(vm.runInContext('fishing.caught.length',sandbox),0);
assert.equal(vm.runInContext('fishing.deck.every(e=>e.start>=1910 && e.start<=1929)',sandbox),true);
sandbox.localStorage.setItem=()=>{throw Error('Quota exceeded');};
byClass(get('#fishing-water'),'time-light')[0].onclick();assert.equal(vm.runInContext('fishing.saved',sandbox),false);
vm.runInContext('closeFishing()',sandbox);
console.log('PASS: fishing era decks, duplicate guards, five-catch completion, persistence, next round, storage failure and return camera');

// Earlier-or-later: answering reveals years, right answers grow the streak and light up the discovery map, a wrong answer ends the run.
{
 const writes=[];sandbox.localStorage.setItem=(key,value)=>writes.push({key,value});
 vm.runInContext("state.zoom=2;state.mapMode='era'",sandbox);
 get('#duel-start').onclick();
 assert.equal(vm.runInContext('duel.active',sandbox),true);
 assert.equal(vm.runInContext("state.mapMode",sandbox),'discovery');
 assert.equal(get('#duel-panel').hidden,false);
 const cards=()=>byClass(get('#duel-panel'),'duel-card');
 assert.equal(cards().length,2);
 assert(cards().every(c=>c.children.some(ch=>ch.textContent==='????')),'years hidden before answering');
 assert.equal(get('#duel-pins').children.length,2);
 const before=vm.runInContext('discovered.size',sandbox);
 const earlierIndex=vm.runInContext('duel.pair[0].start<duel.pair[1].start?0:1',sandbox);
 cards()[earlierIndex].onclick();
 assert.equal(vm.runInContext('duel.streak',sandbox),1);
 assert.equal(vm.runInContext('duel.best',sandbox),1);
 assert(vm.runInContext('discovered.size',sandbox)>before,'discovery grows');
 assert(writes.some(w=>w.key===game.DUEL_KEY)&&writes.some(w=>w.key===game.DISCOVERY_KEY));
 const years=byClass(get('#duel-panel'),'duel-year mono');assert.equal(years.length,2);assert(years.every(y=>y.textContent!=='????'),'years revealed');
 vm.runInContext('continueDuel()',sandbox);
 const later=vm.runInContext('duel.pair[0].start<duel.pair[1].start?1:0',sandbox);
 cards()[later].onclick();
 assert.equal(vm.runInContext('duel.answer.right',sandbox),false);
 assert.equal(vm.runInContext('duel.best',sandbox),1);
 byClass(get('#duel-panel'),'duel-next')[0].onclick();
 assert.equal(vm.runInContext('duel.streak',sandbox),0);
 vm.runInContext('closeDuel()',sandbox);
 assert.equal(vm.runInContext('duel.active',sandbox),false);
 assert.equal(vm.runInContext('state.mapMode',sandbox),'era');
 assert.equal(vm.runInContext('state.zoom',sandbox),2);
 // Opening an event counts as a discovery; the map toggle shows progress per region.
 const size=vm.runInContext('discovered.size',sandbox);
 vm.runInContext("choose(events.find(e=>!discovered.has(e.id)&&!e.unmapped).id)",sandbox);
 assert.equal(vm.runInContext('discovered.size',sandbox),size+1);
 get('#discovery-toggle').onclick();
 assert.equal(get('#discovery-bar').hidden,false);
 get('#discovery-toggle').onclick();
 assert.equal(get('#discovery-bar').hidden,true);
 console.log('PASS: earlier-or-later streaks, reveal, wrong-answer reset, persistence, discovery map toggle and return camera');
}
