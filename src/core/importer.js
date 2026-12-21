import * as XLSX from 'xlsx';
import { esc } from './utils.js';

export const HEADERS = {
  item:['Title','Description','Parent Path','Order'],
  lesson:['Title','Parent Path','Order','Content'],
  note:['Title','Parent Path','Order','Content'],
  quiz:['Quiz Title','Parent Path','Question Order','Question Type','Prompt','Option A','Option B','Option C','Option D','Correct Answer','Case Sensitive','Accepted Answers','Explanation'],
  flashcards:['Deck Title','Parent Path','Card Order','Prompt','Answer','Explanation'],
  exercise:['Title','Parent Path','Order','Instructions','Reference Answer','Self-check Criteria'],
  material:['Title','Parent Path','Order','Description','Source','File Name'],
};
export function downloadTemplate(type) {
  const wb=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([HEADERS[type]]),'Import');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['General Learning App import guide'],['Parent Path','Use Item titles from the challenge root, separated with >. Example: Parts of Speech > Noun. Leave blank for the challenge root.'],['Quiz / Flashcards','Repeat the Quiz Title or Deck Title on every related question/card row.'],['Question Type','Use mcq, truefalse, or typed. For MCQ Correct Answer must exactly match an option.'],['Material files','Select source files separately in the app and match exact File Name.']]),'Read Me');
  XLSX.writeFile(wb,`general-${type}-import-template.xlsx`);
}
export async function readWorkbook(file) {
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'}); const sheet=wb.Sheets.Import || wb.Sheets[wb.SheetNames[0]];
  if(!sheet) throw new Error('The workbook has no readable sheet.');
  return XLSX.utils.sheet_to_json(sheet,{defval:'',raw:false}).map(row=>Object.fromEntries(Object.entries(row).map(([k,v])=>[String(k).trim(),String(v??'').trim()])));
}
export function renderImportPreview(rows, type) {
  return `<div class="import-preview-table"><table><thead><tr><th>Title / activity</th><th>Parent path</th><th>Details</th></tr></thead><tbody>${rows.slice(0,30).map(r=>`<tr><td>${esc(r.title||r.groupTitle||'')}</td><td>${esc(r.parentPath||'Challenge root')}</td><td>${esc(r.detail||'')}</td></tr>`).join('')}</tbody></table>${rows.length>30?`<small>Showing first 30 of ${rows.length} rows.</small>`:''}</div>`;
}
