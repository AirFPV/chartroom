// Startet die ETF-Paper-Version V20-H1 (Spielgeld), getrennt von allen anderen Bots. Prüft zuerst die Prüfsummen.
import fs from 'fs';
import crypto from 'crypto';
const DIR = new URL('./etf/paper/v20-h1/', import.meta.url), OUT = 'state/paper-etf/v20-h1', sha = b => crypto.createHash('sha256').update(b).digest('hex');
const bad = fs.readFileSync(new URL('MANIFEST.sha256', DIR), 'utf8').trim().split('\n').map(l => l.split(/\s+/)).filter(([h, f]) => sha(fs.readFileSync(new URL(f, DIR))) !== h).map(x => x[1]);
if (bad.length) { console.error('Prüfsumme weicht ab: ' + bad.join(', ')); process.exit(1) }
const { run } = await import(new URL('run.mjs', DIR)), r = await run(DIR, OUT);
if (r.changed || !fs.existsSync('state/paper-etf/summary.json')) { fs.writeFileSync('state/paper-etf/summary.json', JSON.stringify({ at: new Date().toISOString(), versions: { 'v20-h1': r.summary } }, null, 1)); fs.writeFileSync('state/.changed', '1') }
console.log('v20-h1', JSON.stringify(r.summary));
