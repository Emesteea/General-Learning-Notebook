import { getAll, getSetting, put, putMany, remove, replaceAll, STORE_NAMES } from './db.js';
import { cleanHtml, esc } from './utils.js';

const FORMAT = 'general-learning-notebook-backup';
const VERSION = 1;
let backupTimer;
let onStatus = () => {};
export function setBackupStatusListener(fn) { onStatus = typeof fn === 'function' ? fn : () => {}; }
function announce(status, message) { onStatus({ status, message }); }
function bytesToBase64(bytes) { let binary = ''; const step = 0x8000; for (let i=0;i<bytes.length;i+=step) binary += String.fromCharCode(...bytes.subarray(i, i+step)); return btoa(binary); }
function base64ToBlob(value, type) { const binary = atob(value); const bytes = new Uint8Array(binary.length); for (let i=0;i<binary.length;i++) bytes[i]=binary.charCodeAt(i); return new Blob([bytes], { type: type || 'application/octet-stream' }); }
export async function backupPayload() {
  const records = Object.fromEntries(await Promise.all(STORE_NAMES.map(async (store) => [store, await getAll(store)])));
  const assets = await Promise.all(records.assets.map(async (asset) => ({ ...asset, blob: undefined, base64: bytesToBase64(new Uint8Array(await asset.blob.arrayBuffer())) })));
  records.assets = assets;
  records.settings = records.settings.filter((s) => s.key !== 'backupFolder');
  return { format: FORMAT, version: VERSION, createdAt: new Date().toISOString(), data: records };
}
function download(blob, filename) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download=filename; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1500); }
export async function downloadBackup() { const payload = await backupPayload(); download(new Blob([JSON.stringify(payload)], {type:'application/json'}), `general-learning-backup-${new Date().toISOString().slice(0,10)}.json`); announce('success','Backup downloaded.'); }
export async function restoreBackup(file) {
  const parsed = JSON.parse(await file.text());
  if (parsed.format !== FORMAT || !parsed.data || parsed.version > VERSION) throw new Error('This is not a supported General Learning backup.');
  const data = {};
  for (const store of STORE_NAMES) data[store] = Array.isArray(parsed.data[store]) ? parsed.data[store] : [];
  for (const store of STORE_NAMES) if (data[store].some((row) => !row || typeof row !== 'object' || Array.isArray(row))) throw new Error(`The backup contains invalid ${store} data.`);
  const unique = (store, keyName = 'id') => { const ids = new Set(); for (const row of data[store]) { const key = row[keyName]; if (typeof key !== 'string' || !key || ids.has(key)) throw new Error(`The backup contains a missing or duplicate key in ${store}.`); ids.add(key); } return ids; };
  const challengeIds = unique('challenges');
  const entryIds = unique('entries');
  unique('sessions'); unique('assets'); unique('imports'); unique('settings', 'key');
  const entriesById = new Map(data.entries.map((row) => [row.id, row]));
  for (const row of data.entries) {
    if (!challengeIds.has(row.challengeId)) throw new Error(`Entry “${row.title || row.id}” refers to a missing challenge.`);
    if (row.parentId) { const parent = entriesById.get(row.parentId); if (!parent || parent.type !== 'item' || parent.challengeId !== row.challengeId) throw new Error(`Entry “${row.title || row.id}” has an invalid Item parent.`); }
  }
  for (const row of data.entries) { const seen = new Set([row.id]); let parent = row.parentId; while (parent) { if (seen.has(parent)) throw new Error('The backup contains a circular Item hierarchy.'); seen.add(parent); parent = entriesById.get(parent)?.parentId || null; } }
  for (const session of data.sessions) {
    if (session.challengeId && !challengeIds.has(session.challengeId)) throw new Error('A practice session refers to a missing challenge.');
    if (session.entryId && !entryIds.has(session.entryId)) throw new Error('A practice session refers to a missing entry.');
    if (session.entryId && session.challengeId && entriesById.get(session.entryId).challengeId !== session.challengeId) throw new Error('A practice session links an entry from another challenge.');
  }
  for (const asset of data.assets) if (!entryIds.has(asset.entryId) || typeof asset.base64 !== 'string' || asset.challengeId !== entriesById.get(asset.entryId).challengeId) throw new Error(`Attachment “${asset.fileName || asset.id}” is invalid or has no linked entry.`);
  data.entries = data.entries.map((row) => ['lesson', 'note'].includes(row.type) ? { ...row, content: cleanHtml(row.content || '') } : row);
  data.assets = data.assets.map((asset) => ({ ...asset, blob: base64ToBlob(asset.base64, asset.mimeType), base64: undefined }));
  const settings = await getAll('settings');
  await downloadBackup();
  await replaceAll(data);
  const folder = settings.find((s) => s.key === 'backupFolder');
  if (folder) await put('settings', folder);
  announce('success','Backup restored.');
}
export async function connectBackupFolder() {
  if (!window.showDirectoryPicker) throw new Error('Folder backups are not available in this browser. Download a manual backup instead.');
  const handle = await window.showDirectoryPicker({mode:'readwrite'});
  if (await handle.requestPermission({mode:'readwrite'}) !== 'granted') throw new Error('Folder access was not granted.');
  await put('settings',{key:'backupFolder',value:handle});
  await writeAutomaticBackup(); return handle.name;
}
export function scheduleAutomaticBackup() { clearTimeout(backupTimer); backupTimer=setTimeout(()=>writeAutomaticBackup().catch((e)=>announce('warning',e.message)),900); }
export async function writeAutomaticBackup() {
  const handle = await getSetting('backupFolder'); if (!handle) return;
  if (await handle.queryPermission({mode:'readwrite'}) !== 'granted') { announce('warning','Automatic backup needs folder permission.'); return; }
  announce('pending','Saving automatic backup…'); const payload=await backupPayload();
  const filename=`general-learning-auto-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
  const file=await handle.getFileHandle(filename,{create:true}); const writer=await file.createWritable(); await writer.write(JSON.stringify(payload)); await writer.close();
  const verify=JSON.parse(await (await file.getFile()).text());
  if(verify.format!==FORMAT||verify.data?.entries?.length!==payload.data.entries.length||verify.data?.assets?.length!==payload.data.assets.length||verify.data?.sessions?.length!==payload.data.sessions.length)throw new Error('Automatic backup verification failed.');
  await put('settings',{key:'lastBackupAt',value:payload.createdAt});
  const versions=[]; for await (const [name,item] of handle.entries()) if(item.kind==='file'&&name.startsWith('general-learning-auto-')) versions.push(name);
  versions.sort(); while(versions.length>5) await handle.removeEntry(versions.shift()); announce('success','Automatic backup saved.');
}
export async function backupStatus() {
  const handle=await getSetting('backupFolder'); const last=await getSetting('lastBackupAt');
  if(!handle) return {connected:false,name:'',last};
  try { const permission=await handle.queryPermission({mode:'readwrite'}); return {connected:permission==='granted',name:handle.name,last}; } catch { return {connected:false,name:handle.name,last}; }
}
export function backupHelp(status) { return `<div class="backup-status-card"><strong>${status.connected?'Automatic backups connected':status.name?'Backup folder needs permission':'No backup folder connected'}</strong><span>${status.name?esc(status.name):'Manual downloads are always available.'}</span><small>${status.last?`Last automatic backup: ${new Date(status.last).toLocaleString()}`:'No automatic backup has completed.'}</small></div>`; }
