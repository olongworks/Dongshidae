// 저장 순서가 탐색 순서입니다. 메모 수정은 기존 순서를 바꾸지 않습니다.
export const JOURNAL_KEY = 'contemporary.journal.v1';
export function cleanJournal(value, validIds) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap(item => {
    if (!item || typeof item.id !== 'string' || !validIds.has(item.id) || seen.has(item.id) || typeof item.note !== 'string') return [];
    const note = item.note.trim().slice(0, 280);
    if (!note) return [];
    seen.add(item.id);
    return [{id: item.id, note}];
  });
}
export function updateJournal(entries, id, value) {
  const note = value.trim().slice(0, 280);
  if (!note) return entries.filter(item => item.id !== id);
  if (entries.some(item => item.id === id)) return entries.map(item => item.id === id ? {id, note} : item);
  return [...entries, {id, note}];
}
