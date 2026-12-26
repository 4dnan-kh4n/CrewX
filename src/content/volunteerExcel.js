import { strToU8, zipSync } from 'fflate';

const clean = value => String(value ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').slice(0, 32767);
const xml = value => clean(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const xmlFile = content => strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${content}`);
const questionKey = q => JSON.stringify([q.id, q.label]);
const answerText = value => Array.isArray(value) ? value.join(', ') : (value ?? '');

export async function fetchVolunteerResponses(client, formId, signal) {
  const all = [], pageSize = 200;
  while (true) {
    const {data,error} = await client.from('volunteer_submissions').select('id,full_name,email,phone,answers,questions_snapshot,review_status,created_at').eq('form_id',formId).order('created_at',{ascending:true}).order('id',{ascending:true}).range(all.length,all.length+pageSize-1).abortSignal(signal);
    if (error) throw error;
    if (!Array.isArray(data)) throw new Error('Could not load volunteer responses.');
    all.push(...data);
    if (data.length < pageSize) return all;
  }
}

function columnName(index) {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + (n - 1) % 26) + name;
  return name;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '' : new Intl.DateTimeFormat('en-IN', { timeZone:'Asia/Kolkata', dateStyle:'medium', timeStyle:'short' }).format(date);
}

function decodePhoto(base64) {
  const raw = atob(base64.replace(/\s/g, ''));
  return Uint8Array.from(raw, char => char.charCodeAt(0));
}

function photoSize(bytes) {
  // Read JPEG frame dimensions so portrait and landscape photos fit without stretching.
  let offset = 2;
  while (offset + 8 < bytes.length) {
    if (bytes[offset] !== 0xff) break;
    const marker = bytes[offset + 1];
    const length = (bytes[offset + 2] << 8) | bytes[offset + 3];
    if (length < 2 || offset + 2 + length > bytes.length) break;
    if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
      const height = (bytes[offset + 5] << 8) | bytes[offset + 6];
      const width = (bytes[offset + 7] << 8) | bytes[offset + 8];
      if (width && height) return { width, height };
    }
    offset += length + 2;
  }
  return { width:1, height:1 };
}

// All values are stored as inline strings, so an answer beginning with '=' remains text.
export function createVolunteerWorkbook(rows, photos = null) {
  const questions = new Map();
  for (const row of rows) for (const q of row.questions_snapshot || []) {
    if (q.id && q.label && !questions.has(questionKey(q))) questions.set(questionKey(q), q);
  }
  const counts = new Map();
  const questionColumns = [...questions.entries()].map(([key, q]) => {
    const label = `Question: ${q.label}`;
    const count = (counts.get(label) || 0) + 1; counts.set(label, count);
    return { key, question:q, header:count === 1 ? label : `${label} (${count})` };
  });
  const headers = [...(photos ? ['Photo'] : []), 'Full name', 'Email', 'Mobile number', 'Review status', 'Registered at (India time)', ...questionColumns.map(q => q.header)];
  const statuses = {new:'New', shortlisted:'Shortlisted', not_selected:'Not selected'};
  const cell = (value, col, row, style = 0) => `<c r="${columnName(col)}${row}" t="inlineStr"${style ? ` s="${style}"` : ''}><is><t xml:space="preserve">${xml(value)}</t></is></c>`;
  const sheetRows = [`<row r="1" ht="28" customHeight="1">${headers.map((h,i) => cell(h,i,1,1)).join('')}</row>`];
  const drawings = [];
  const files = {};
  rows.forEach((row,index) => {
    const snapshot = new Map((row.questions_snapshot || []).map(q => [questionKey(q), q]));
    const values = [...(photos ? [''] : []), row.full_name, row.email, row.phone, statuses[row.review_status] || row.review_status, formatDate(row.created_at), ...questionColumns.map(({key,question}) => snapshot.has(key) ? answerText(row.answers?.[question.id]) : '')];
    const rowNumber = index + 2;
    sheetRows.push(`<row r="${rowNumber}"${photos ? ' ht="58" customHeight="1"' : ''}>${values.map((v,i) => cell(v,i,rowNumber)).join('')}</row>`);
    if (photos) {
      const encoded = photos[row.id];
      if (!encoded) throw new Error('A volunteer photo is unavailable. Please try again or export without photos.');
      const id = drawings.length + 1;
      const image = decodePhoto(encoded);
      const size = photoSize(image);
      const scale = 609600 / Math.max(size.width,size.height);
      const cx = Math.round(size.width * scale), cy = Math.round(size.height * scale);
      const x = 38100 + Math.round((609600 - cx) / 2), y = 38100 + Math.round((609600 - cy) / 2);
      files[`xl/media/image${id}.jpg`] = [image, { level:0 }];
      drawings.push(`<xdr:oneCellAnchor><xdr:from><xdr:col>0</xdr:col><xdr:colOff>${x}</xdr:colOff><xdr:row>${rowNumber - 1}</xdr:row><xdr:rowOff>${y}</xdr:rowOff></xdr:from><xdr:ext cx="${cx}" cy="${cy}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id}" name="Volunteer photo ${id}"/><xdr:cNvPicPr/></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`);
    }
  });
  const hasPhotos = drawings.length > 0;
  files['[Content_Types].xml'] = xmlFile(`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${hasPhotos ? '<Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>' : ''}<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`);
  files['_rels/.rels'] = xmlFile('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  files['xl/workbook.xml'] = xmlFile('<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Volunteers" sheetId="1" r:id="rId1"/></sheets></workbook>');
  files['xl/_rels/workbook.xml.rels'] = xmlFile('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
  files['xl/styles.xml'] = xmlFile('<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF242424"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
  files['xl/worksheets/sheet1.xml'] = xmlFile(`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${headers.map((_,i) => `<col min="${i+1}" max="${i+1}" width="${photos && i === 0 ? 12 : i >= headers.length-questionColumns.length ? 34 : 24}" customWidth="1"/>`).join('')}</cols><sheetData>${sheetRows.join('')}</sheetData><autoFilter ref="A1:${columnName(headers.length-1)}${rows.length+1}"/>${hasPhotos ? '<drawing r:id="rId1"/>' : ''}</worksheet>`);
  if (hasPhotos) {
    files['xl/worksheets/_rels/sheet1.xml.rels'] = xmlFile('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"/></Relationships>');
    files['xl/drawings/drawing1.xml'] = xmlFile(`<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${drawings.join('')}</xdr:wsDr>`);
    files['xl/drawings/_rels/drawing1.xml.rels'] = xmlFile(`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${drawings.map((_,i) => `<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${i+1}.jpg"/>`).join('')}</Relationships>`);
  }
  return zipSync(files, { level:6 });
}
