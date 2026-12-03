import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cleanJournal, updateJournal} from './journal.js';
test('메모가 기록을 만들고, 수정은 순서를 보존하며 삭제는 기록을 제거한다', () => {
 let entries = updateJournal([], '20', ' 처음 배운 점 ');
 entries = updateJournal(entries, '5', '내 기억');
 entries = updateJournal(entries, '20', '수정한 메모');
 assert.deepEqual(entries, [{id:'20',note:'수정한 메모'},{id:'5',note:'내 기억'}]);
 entries = updateJournal(entries, '20', ' ');
 assert.deepEqual(entries, [{id:'5',note:'내 기억'}]);
 assert.deepEqual(updateJournal(entries,'20','다시 기록').map(e=>e.id), ['5','20']);
});
test('저장된 순서를 복원하고 잘못된 항목과 중복을 제외한다', () => {
 const ids = new Set(['1','2']);
 const stored = JSON.parse(JSON.stringify([{id:'2',note:'기억'},{id:'1',note:'배움'}]));
 assert.deepEqual(cleanJournal(stored,ids),stored);
 assert.deepEqual(cleanJournal([null,{id:'missing',note:'x'},{id:'1',note:' '},{id:'2',note:'ok'},{id:'2',note:'중복'},{id:'1',note:42}],ids),[{id:'2',note:'ok'}]);
 assert.deepEqual(cleanJournal({},ids),[]);
 assert.equal(updateJournal([],'1','a'.repeat(300))[0].note.length,280);
});
