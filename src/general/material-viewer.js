import { esc } from '../core/utils.js';

const WORD_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';

async function extractZipEntry(blob, targetName) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const lowerBound = Math.max(0, bytes.length - 65557);
  let endRecord = -1;
  for (let offset = bytes.length - 22; offset >= lowerBound; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) { endRecord = offset; break; }
  }
  if (endRecord < 0) throw new Error('The Word file is not a readable ZIP document.');
  const count = view.getUint16(endRecord + 10, true);
  const centralOffset = view.getUint32(endRecord + 16, true);
  const decoder = new TextDecoder();
  let cursor = centralOffset;
  for (let index = 0; index < count; index += 1) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const commentLength = view.getUint16(cursor + 32, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLength));
    if (name === targetName) {
      if (compressedSize === 0xffffffff || localOffset === 0xffffffff) throw new Error('This Word file uses an unsupported ZIP64 layout.');
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const dataOffset = localOffset + 30 + localNameLength + localExtraLength;
      const compressed = bytes.slice(dataOffset, dataOffset + compressedSize);
      if (method === 0) return compressed;
      if (method !== 8 || typeof DecompressionStream === 'undefined') throw new Error('This browser cannot preview this Word compression format.');
      const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error('The Word file does not contain its main document text.');
}

export async function renderDocxPreview(blob) {
  const xmlBytes = await extractZipEntry(blob, 'word/document.xml');
  const xml = new TextDecoder().decode(xmlBytes);
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) throw new Error('The Word document text could not be parsed.');
  const paragraphs = [...doc.getElementsByTagNameNS(WORD_NS, 'p')];
  const blocks = paragraphs.map((paragraph) => {
    const text = (paragraph.textContent || '').replace(/\u00a0/g, ' ').trim();
    if (!text) return '';
    const style = paragraph.getElementsByTagNameNS(WORD_NS, 'pStyle')[0]?.getAttributeNS(WORD_NS, 'val') || '';
    const tag = /heading\s*1/i.test(style) ? 'h2' : /heading\s*2/i.test(style) ? 'h3' : 'p';
    return `<${tag}>${esc(text)}</${tag}>`;
  }).filter(Boolean);
  if (!blocks.length) return '<p>This Word document has no readable body text. Download the original to view its contents.</p>';
  return `<p class="small-muted">Basic text preview. Layout, images, and advanced Word formatting may differ; download the original for full fidelity.</p><div class="rich-content">${blocks.join('')}</div>`;
}
