// Startet den Labor-Kandidaten k1-0 im Paper-Betrieb (Spielgeld), getrennt von allen anderen Bots. Prüft zuerst die Prüfsummen.
import fs from 'fs';
import crypto from 'crypto';
globalThis.window = globalThis;
const DIR = new URL('./lab/paper/k1-0/', import.meta.url), OUT = 'state/paper-lab/k1-0';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const bad = fs.readFileSync(new URL('MANIFEST.sha256', DIR), 'utf8').trim().split('\n').map(l => l.split(/\s+/)).filter(([h, f]) => sha(fs.readFileSync(new URL(f, DIR))) !== h).map(x => x[1]);
fs.mkdirSync(OUT, { recursive: true }); let summary;
if (bad.length) { fs.appendFileSync(OUT + '/log.jsonl', JSON.stringify({ t: new Date().toISOString(), ver: 'k1-0', type: 'error', why: 'Prüfsumme weicht ab: ' + bad.join(', ') }) + '\n'); summary = { error: 'Prüfsumme weicht ab' }; fs.writeFileSync('state/.changed', '1') }
else { const { runK1 } = await import(new URL('run.mjs', DIR)); const r = await runK1(DIR, OUT); summary = r.summary; if (r.changed) fs.writeFileSync('state/.changed', '1'); console.log('k1-0 Konto', summary.konto, 'Trades', summary.trades, 'offen', summary.offen.length) }
fs.writeFileSync('state/paper-lab/summary.json', JSON.stringify({ at: new Date().toISOString(), versions: { 'k1-0': summary } }, null, 1));
