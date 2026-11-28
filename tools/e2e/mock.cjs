// Mô phỏng tối thiểu SpreadsheetApp để chạy thử Code.gs
const fs = require('fs'); const vm = require('vm');
const chain = () => new Proxy(function(){}, { get: (t, k) => k === 'build' ? () => ({}) : () => chain(), apply: () => chain() });
class Range {
  constructor(sh, r, c, nr, nc) {
    if (r < 1 || c < 1 || r + nr - 1 > sh.maxRows || c + nc - 1 > sh.maxCols) throw new Error(`Range out of bounds ${sh.name} r${r} c${c} ${nr}x${nc} (max ${sh.maxRows}x${sh.maxCols})`);
    Object.assign(this, { sh, r, c, nr, nc });
  }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) { const v = (this.sh.g[this.r - 1 + i] || [])[this.c - 1 + j]; row.push(v === undefined ? '' : v); } o.push(row); } return o; }
  getValue() { return this.getValues()[0][0]; }
  setValues(v) { if (v.length !== this.nr || v.some(r => r.length !== this.nc)) throw new Error('dim mismatch'); v.forEach((row, i) => row.forEach((x, j) => { const R = this.r - 1 + i; (this.sh.g[R] = this.sh.g[R] || [])[this.c - 1 + j] = x; })); return this; }
  clearContent() { this.setValues(Array.from({ length: this.nr }, () => Array(this.nc).fill(''))); return this; }
  createFilter() { this.sh.filter = { remove: () => { this.sh.filter = null; } }; return this.sh.filter; }
}
Range.prototype.clearFormat = function () { return this; };
for (const m of ['setNumberFormat', 'setFontWeight', 'setBackground', 'setFontColor', 'setWrap', 'setFontStyle']) Range.prototype[m] = function () { return this; };
class Sheet {
  constructor(name, maxRows = 1000) { this.name = name; this.g = []; this.maxRows = maxRows; this.maxCols = 26; this.filter = null; this.hidden = false; }
  getName() { return this.name; } setName(n) { this.name = n; return this; }
  getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
  getLastRow() { for (let i = this.g.length - 1; i >= 0; i--) if ((this.g[i] || []).some(v => v !== '' && v !== undefined && v !== null)) return i + 1; return 0; }
  getLastColumn() { let m = 0; this.g.forEach(r => (r || []).forEach((v, j) => { if (v !== '' && v !== undefined) m = Math.max(m, j + 1); })); return m; }
  getMaxRows() { return this.maxRows; }
  getMaxColumns() { return this.maxCols; }
  insertRowsAfter(after, n) { this.maxRows += n; }
  clear() { this.g = []; return this; }
  setFrozenRows() {} setColumnWidth() {} setConditionalFormatRules() {} hideSheet() { this.hidden = true; return this; }
  getCharts() { return this.charts || []; } removeChart() {} insertChart(c) { (this.charts = this.charts || []).push(c); } newChart() { return chain(); } setTabColor() { return this; }
  getFilter() { return this.filter; }
  copyTo(ss) { const s = new Sheet('Copy of ' + this.name, this.maxRows); s.g = JSON.parse(JSON.stringify(this.g)); ss.sheets.push(s); return s; }
}
const ss = { sheets: [], getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }, insertSheet(n) { const s = new Sheet(n); this.sheets.push(s); return s; } };
const fmtParts = (d) => { const o = {}; new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(d).forEach(p => o[p.type] = p.value); return o; };
const Utilities = { formatDate(d, tz, f) { const p = fmtParts(d); const u = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[p.weekday];
  return f.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day).replace('HH', p.hour).replace('mm', p.minute).replace(/^u$/, String(u)).replace(/^H$/, String(Number(p.hour))); } };
let FETCH = {};
const ctx = { console, ss, Sheet, Charts: { ChartType: { LINE: 'LINE' } },
  SpreadsheetApp: { getActiveSpreadsheet: () => ss, getUi: () => { throw new Error('no ui'); }, newConditionalFormatRule: () => chain() },
  Utilities, PropertiesService: { getScriptProperties: () => ({ getProperty: k => ctx.PROPS[k] || null }) }, PROPS: {},
  LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  ScriptApp: { triggers: [], getProjectTriggers() { return this.triggers; }, deleteTrigger(t) { this.triggers = this.triggers.filter(x => x !== t); }, newTrigger(fn) { const self = this; return { timeBased: () => ({ everyHours: (h) => ({ create: () => self.triggers.push({ fn, h }) }) }) }; } },
  UrlFetchApp: { fetch(url) { const v = FETCH[url]; if (v === undefined) throw new Error('blocked ' + url); return { getResponseCode: () => 200, getContentText: () => v }; } },
  setFetch: f => { FETCH = f; },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2], 'utf8'), ctx);
module.exports = ctx;
