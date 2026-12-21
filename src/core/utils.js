export const TYPES = [
  { id: 'item', label: 'Item', plural: 'Items', icon: '▤', category: 'container' },
  { id: 'lesson', label: 'Lesson', plural: 'Lessons', icon: '▤', category: 'content' },
  { id: 'note', label: 'Note', plural: 'Notes', icon: '✎', category: 'content' },
  { id: 'quiz', label: 'Quiz', plural: 'Quizzes', icon: '☑', category: 'activity' },
  { id: 'flashcards', label: 'Flashcards', plural: 'Flashcard decks', icon: '▣', category: 'activity' },
  { id: 'exercise', label: 'Exercise', plural: 'Exercises', icon: '✍', category: 'activity' },
  { id: 'material', label: 'Material', plural: 'Materials', icon: '▧', category: 'content' },
];
export const uid = () => crypto.randomUUID?.() || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
export const esc = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
export const escapeHtml = esc;
export function natural(a, b) { return String(a || '').localeCompare(String(b || ''), undefined, { numeric: true, sensitivity: 'base' }); }
export function sortRows(rows, mode = 'manual') {
  const copy = [...rows];
  if (mode === 'original') return copy.sort((a,b) => (Date.parse(a.createdAt || '') || 0) - (Date.parse(b.createdAt || '') || 0) || (a.originalOrder ?? a.sortOrder ?? 0) - (b.originalOrder ?? b.sortOrder ?? 0) || natural(a.title,b.title));
  if (mode === 'title-asc') return copy.sort((a,b) => natural(a.title,b.title));
  if (mode === 'title-desc') return copy.sort((a,b) => natural(b.title,a.title));
  if (mode === 'modified-newest') return copy.sort((a,b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  if (mode === 'modified-oldest') return copy.sort((a,b) => (a.updatedAt || '').localeCompare(b.updatedAt || ''));
  return copy.sort((a,b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
export function cleanHtml(html = '') {
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  const allowed = new Set(['P','BR','STRONG','B','EM','I','U','H2','H3','UL','OL','LI','A','BLOCKQUOTE','IMG']);
  const scrub = (node) => [...node.childNodes].forEach((child) => {
    if (child.nodeType !== Node.ELEMENT_NODE) { if (child.nodeType !== Node.TEXT_NODE) child.remove(); return; }
    if (!allowed.has(child.tagName)) { child.replaceWith(...child.childNodes); return; }
    [...child.attributes].forEach((attr) => { if (child.tagName === 'A' && attr.name === 'href') { try { if (!['http:','https:','mailto:'].includes(new URL(attr.value, location.href).protocol)) child.removeAttribute(attr.name); } catch { child.removeAttribute(attr.name); } } else if (child.tagName==='IMG'&&['src','alt'].includes(attr.name)) { if(attr.name==='src'&&!/^data:image\/(png|jpeg|gif|webp);base64,/i.test(attr.value)) child.removeAttribute(attr.name); } else if (attr.name !== 'href') child.removeAttribute(attr.name); });
    if (child.tagName === 'A') { child.setAttribute('target','_blank'); child.setAttribute('rel','noopener noreferrer'); }
    scrub(child);
  });
  scrub(doc.body); return doc.body.innerHTML;
}
export function textContent(html = '') { const div = document.createElement('div'); div.innerHTML = html; return (div.textContent || '').replace(/\s+/g,' ').trim(); }
export function duration(seconds = 0) { const n = Math.max(0, Math.floor(seconds)); return n >= 3600 ? `${Math.floor(n/3600)}h ${Math.floor(n%3600/60)}m` : n >= 60 ? `${Math.floor(n/60)}m ${n%60}s` : `${n}s`; }
export function count(rows) { return { total: rows.length, complete: rows.filter((row) => row.completed).length }; }
