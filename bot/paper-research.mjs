// Startet die Forschungsversion r1-0 im Paper-Betrieb (Spielgeld), getrennt von den eingefrorenen Bots in bot/frozen/ (bot/paper.mjs bleibt unverändert).
// Prüft zuerst die Prüfsummen; weicht eine Datei ab, handelt die Version nicht.
import fs from 'fs';
import crypto from 'crypto';
globalThis.window = globalThis;
const DIR = new URL('./research/r1-0/', import.meta.url), OUT = 'state/paper-research/r1-0';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const man = fs.readFileSync(new URL('MANIFEST.sha256', DIR), 'utf8').trim().split('\n').map(l => l.split(/\s+/));
const bad = man.filter(([h, f]) => sha(fs.readFileSync(new URL(f, DIR))) !== h).map(x => x[1]);
fs.mkdirSync(OUT, { recursive: true });
let summary;
if (bad.length) { fs.appendFileSync(OUT + '/log.jsonl', JSON.stringify({ t: new Date().toISOString(), ver: 'r1-0', type: 'error', why: 'Prüfsumme weicht ab: ' + bad.join(', ') }) + '\n'); summary = { error: 'Prüfsumme weicht ab' }; fs.writeFileSync('state/.changed', '1') }
else { const { runResearch } = await import(new URL('run.mjs', DIR)); const r = await runResearch(DIR, OUT); summary = r.summary; if (r.changed) fs.writeFileSync('state/.changed', '1'); console.log('r1-0 Konto', summary.konto, 'Trades', summary.trades, 'offen', summary.offen.length) }
fs.writeFileSync('state/paper-research/summary.json', JSON.stringify({ at: new Date().toISOString(), versions: { 'r1-0': summary } }, null, 1));
