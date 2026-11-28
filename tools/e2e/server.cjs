process.argv[2] = require('path').resolve(__dirname, '../../apps-script/Code.gs');
const ctx = require('./mock.cjs');
const http = require('http'); const fs = require('fs');
const all = JSON.parse(fs.readFileSync(process.env.DRAWS_JSON, 'utf8'));
const GH = 'https://raw.githubusercontent.com/vietvudanh/vietlott-data/master/data/power645.jsonl';
let upto = all.length - 3; // giai đoạn A: thiếu 3 kỳ cuối
const feed = () => ctx.setFetch({ [GH]: all.slice(0, upto).map((r, i) => JSON.stringify({ date: r[0], id: String(198 + i).padStart(5, '0'), result: r[1] })).join('\n') });
feed();
ctx.PROPS.API_TOKEN = process.env.TOKEN || '';
// nạp ban đầu
ctx.setupMega();
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/advance') { upto++; feed(); res.end(String(all[upto - 1][0])); return; }
  if (u.pathname === '/sheet') {
    const sh = ctx.ss.getSheetByName(u.searchParams.get('name'));
    const fmt = v => v instanceof Date ? v.toISOString().slice(0, 10) : (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(sh ? { rows: sh.g.map(r => (r || []).map(fmt)), charts: (sh.charts || []).length } : null));
    return;
  }
  if (u.pathname === '/dump') {
    const rep = ctx.ss.getSheetByName('DOI_SOAT_CUON_CHIEU'), log = ctx.ss.getSheetByName('DU_DOAN_LOG');
    const fmt = v => v instanceof Date ? v.toISOString().slice(0, 10) : (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v);
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ report: rep.g.map(r => (r || []).map(fmt)), logRows: log.getLastRow() - 1, logSample: log.g.slice(1, 4).concat(log.g.slice(-2)).map(r => r.map(fmt)) }));
    return;
  }
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    const e = { parameter: Object.fromEntries(u.searchParams), postData: { contents: body } };
    const out = req.method === 'POST' ? ctx.doPost(e) : ctx.doGet(e);
    res.setHeader('content-type', 'application/json'); res.end(out.s);
  });
});
srv.listen(8765, () => console.log('server up, kỳ cuối đang có:', all[upto - 1][0]));
