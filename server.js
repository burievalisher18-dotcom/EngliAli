// EngliAli update server: keeps the latest APK and tells the app about it
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || path.join(__dirname, 'data');
const KEY = process.env.ADMIN_KEY || '';
const APK = path.join(DIR, 'app.apk'), META = path.join(DIR, 'version.json');
const MAX = 150 * 1024 * 1024;
fs.mkdirSync(DIR, { recursive: true });

const meta = () => { try { return JSON.parse(fs.readFileSync(META, 'utf8')); } catch { return { versionCode: 0 }; } };
const send = (res, code, body, type = 'application/json') => {
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};
const hash = s => crypto.createHash('sha256').update(String(s)).digest();
const admin = req => KEY.length >= 12 && crypto.timingSafeEqual(hash(req.headers['x-admin-key'] || ''), hash(KEY));
let busy = false;

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  // the app asks permission first before sending the admin key header
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'x-admin-key' }); return res.end(); }
  if (req.method === 'GET' && url === '/version') return send(res, 200, meta());
  if (req.method === 'GET' && url === '/admin') return send(res, admin(req) ? 200 : 401, { ok: admin(req) });
  if (req.method === 'GET' && url === '/apk') {
    if (!fs.existsSync(APK)) return send(res, 404, { error: 'APK hali yuklanmagan' });
    res.writeHead(200, { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Length': fs.statSync(APK).size,
      'Content-Disposition': 'attachment; filename="EngliAli.apk"' });
    return fs.createReadStream(APK).pipe(res);
  }
  if (req.method === 'POST' && url === '/upload') {
    if (!admin(req)) return send(res, 401, { error: "Admin kaliti noto'g'ri" });
    const code = Number(req.headers['x-version-code']);
    if (!Number.isInteger(code) || code <= meta().versionCode) return send(res, 409, { error: 'Versiya serverdagidan yangi emas' });
    if (busy) return send(res, 429, { error: 'Boshqa yuklash ketmoqda' });
    busy = true;
    const tmp = APK + '.tmp', out = fs.createWriteStream(tmp), sum = crypto.createHash('sha256');
    let size = 0, head = null;
    const fail = (status, error) => { busy = false; req.unpipe(); out.destroy(); fs.rm(tmp, { force: true }, () => {}); if (!res.headersSent) send(res, status, { error }); };
    req.on('data', d => { head = head || d.subarray(0, 2); size += d.length; sum.update(d); if (size > MAX) { fail(413, 'Fayl juda katta'); req.destroy(); } });
    req.on('aborted', () => fail(400, 'Yuklash uzildi'));
    out.on('error', () => fail(500, 'Faylni saqlab bo\'lmadi'));
    out.on('finish', () => {
      if (!req.complete) return fail(400, 'Yuklash uzildi');
      if (!head || head.toString() !== 'PK') return fail(400, 'Bu APK emas');
      let notes = '', name = String(req.headers['x-version-name'] || code);
      try { notes = decodeURIComponent(req.headers['x-notes'] || ''); } catch {}
      fs.renameSync(tmp, APK);
      const m = { versionCode: code, versionName: name, notes: notes.slice(0, 600), size, sha256: sum.digest('hex'), date: new Date().toISOString() };
      fs.writeFileSync(META, JSON.stringify(m));
      busy = false;
      send(res, 200, m);
    });
    return req.pipe(out);
  }
  if (req.method === 'GET' && url === '/') {
    const m = meta();
    return send(res, 200, `<!doctype html><meta name="viewport" content="width=device-width"><body style="font:18px sans-serif;text-align:center;padding:40px"><h1>EngliAli</h1>${m.versionCode ? `<p>${String(m.versionName).replace(/[<>&]/g, '')} versiya</p><a href="/apk">Ilovani yuklab olish</a>` : '<p>Hali APK yuklanmagan</p>'}`, 'text/html');
  }
  send(res, 404, { error: 'topilmadi' });
}).listen(process.env.PORT || 3000, () => console.log('EngliAli server ishga tushdi, papka:', DIR));
