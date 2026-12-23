// Startet die ETF-Paper-Versionen (Spielgeld), getrennt von allen anderen Bots. Prüft zuerst die Prüfsummen. Ein Fehler in einer Version stoppt die anderen nicht.
import fs from 'fs';
import crypto from 'crypto';
const sha = b => crypto.createHash('sha256').update(b).digest('hex'), F = 'state/paper-etf/summary.json'; let S = { versions: {} }, ch = false, err = 0; try { S = JSON.parse(fs.readFileSync(F)) } catch (e) {}
for (const [v, dir, art] of [['v24-ibkr', 'v24', 'ibkr'], ['v24-cfd', 'v24', 'cfd'], ['v23', 'v23'], ['v20-h1', 'v20-h1']]) { try { const DIR = new URL('./etf/paper/' + dir + '/', import.meta.url);
  const bad = fs.readFileSync(new URL('MANIFEST.sha256', DIR), 'utf8').trim().split('\n').map(l => l.split(/\s+/)).filter(([h, f]) => sha(fs.readFileSync(new URL(f, DIR))) !== h).map(x => x[1]); if (bad.length) throw Error('Prüfsumme weicht ab: ' + bad.join(', '));
  const { run } = await import(new URL('run.mjs', DIR)), r = await run(DIR, 'state/paper-etf/' + v, Date.now(), ...(art ? [art] : [])); if (r.changed || !S.versions[v]) { S.versions[v] = r.summary; ch = true } console.log(v, JSON.stringify(r.summary)) } catch (e) { err = 1; console.error(v, e.message) } }
if (ch) { S.at = new Date().toISOString(); fs.writeFileSync(F, JSON.stringify(S, null, 1)); fs.writeFileSync('state/.changed', '1') }
process.exit(err);
