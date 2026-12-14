/**
 * Jerky Batches -> Google Sheet connector.
 * Paste this into Extensions > Apps Script in the Google Sheet,
 * then Deploy > New deployment > Web app (Execute as: Me, Who has access: Anyone).
 */

// Optional: set the same secret word here and in the tracker page to block strangers.
const SECRET = '';
const SHEET_NAME = 'Batches';

const HEADERS = ['Batch ID', 'Batch number', 'Date', 'Start weight (kg)', 'Final weight (kg)', 'Yield %', 'Dehydrators used'];
for (let n = 1; n <= 6; n++) {
  HEADERS.push('D' + n + ' temp 2 hr (°F)', 'D' + n + ' temp 5 hr (°F)', 'D' + n + ' final temp (°F)', 'D' + n + ' water activity');
}
HEADERS.push('Status', 'Last updated', '# of bags', 'Best before');

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  // Older sheets: add any new columns (like # of bags) on the right.
  if (sh.getMaxColumns() < HEADERS.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEADERS.length - sh.getMaxColumns());
  const head = sh.getRange(1, 1, 1, HEADERS.length).getValues()[0];
  for (let i = 0; i < HEADERS.length; i++) if (head[i] === '') sh.getRange(1, i + 1).setValue(HEADERS[i]).setFontWeight('bold');
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function num_(v) {
  if (v === '' || v === null || v === undefined) return '';
  const n = Number(v);
  return isNaN(n) ? String(v) : n;
}

function toRow_(b) {
  const start = Number(b.start), end = Number(b.end);
  const yld = start && end ? Math.round((end / start) * 1000) / 10 : '';
  const used = (b.used || []).map(Number);
  const row = [String(b.id), String(b.num || ''), b.date || '', num_(b.start), num_(b.end), yld, used.join(', ')];
  for (let n = 1; n <= 6; n++) {
    const d = (b.d && b.d[n]) || {};
    if (used.indexOf(n) === -1) row.push('', '', '', '');
    else row.push(num_(d.t2), num_(d.t5), num_(d.tf), num_(d.aw));
  }
  row.push(b.done ? 'Done' : 'In progress', new Date(), num_(b.bags), b.bb || '');
  return row;
}

function fmtDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v ?? '');
}

function fromRow_(r) {
  const used = String(r[6] || '').split(',').map(s => Number(s.trim())).filter(Boolean);
  const d = {};
  for (let n = 1; n <= 6; n++) {
    const i = 7 + (n - 1) * 4;
    d[n] = { t2: String(r[i]), t5: String(r[i + 1]), tf: String(r[i + 2]), aw: String(r[i + 3]) };
  }
  const date = fmtDate_(r[2]);
  return { id: String(r[0]), num: String(r[1]), date: String(date), start: String(r[3]), end: String(r[4]), bags: String(r[7 + 24 + 2] ?? ''), bb: fmtDate_(r[7 + 24 + 3]), used: used, d: d, done: r[7 + 24] === 'Done' };
}

// Saves a batch: updates its row if it already exists, otherwise adds a new row.
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (SECRET && body.key !== SECRET) return out_({ ok: false, error: 'Wrong key' });
    const b = body.batch;
    if (!b || !b.id) return out_({ ok: false, error: 'No batch' });
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const sh = sheet_();
      const row = toRow_(b);
      sh.getRange(1, 3, sh.getMaxRows(), 1).setNumberFormat('@'); // keep dates as typed
      sh.getRange(1, HEADERS.length, sh.getMaxRows(), 1).setNumberFormat('@');
      const last = sh.getLastRow();
      let at = -1;
      if (last > 1) {
        const ids = sh.getRange(2, 1, last - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(b.id)) { at = i + 2; break; }
      }
      if (at > 0) sh.getRange(at, 1, 1, row.length).setValues([row]);
      else sh.appendRow(row);
      return out_({ ok: true, row: at > 0 ? at : sh.getLastRow(), updated: at > 0 });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}

// Returns every batch in the sheet, so the page can show them on any device.
function doGet(e) {
  try {
    if (SECRET && (!e.parameter || e.parameter.key !== SECRET)) return out_({ ok: false, error: 'Wrong key' });
    const sh = sheet_();
    const last = sh.getLastRow();
    const rows = last > 1 ? sh.getRange(2, 1, last - 1, HEADERS.length).getValues() : [];
    return out_({ ok: true, batches: rows.filter(r => r[0] !== '').map(fromRow_) });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  }
}
