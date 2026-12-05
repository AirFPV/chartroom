// News-Wächter: liest Krypto-Schlagzeilen (Cointelegraph, Decrypt), lässt sie von einer freien KI einschätzen
// und erkennt gefährliche Ereignisse (Hack, Pleite, Verbot, Crash). Fallback ohne KI: Stichwort-Regeln.
const FEEDS = [['Cointelegraph', 'https://cointelegraph.com/rss'], ['Decrypt', 'https://decrypt.co/feed']];
const COINS = ['BTC','ETH','SOL','BNB','XRP','ADA','DOGE','AVAX','LINK','DOT','LTC','TRX','ATOM','NEAR','UNI','BCH','ETC','XLM','SUI','AAVE','FIL','APT','ARB','OP','INJ','ALGO','ICP','HBAR','VET','SAND','MANA','AXS','EGLD','THETA','SHIB','PEPE','TON','RUNE','GRT','CRV'];
const NAMES = { bitcoin: 'BTC', ethereum: 'ETH', ether: 'ETH', solana: 'SOL', ripple: 'XRP', cardano: 'ADA', dogecoin: 'DOGE', avalanche: 'AVAX', chainlink: 'LINK', polkadot: 'DOT', litecoin: 'LTC', tron: 'TRX', cosmos: 'ATOM', uniswap: 'UNI', stellar: 'XLM', aave: 'AAVE', filecoin: 'FIL', aptos: 'APT', arbitrum: 'ARB', optimism: 'OP', injective: 'INJ', algorand: 'ALGO', hedera: 'HBAR', vechain: 'VET', shiba: 'SHIB', pepe: 'PEPE', toncoin: 'TON', thorchain: 'RUNE', curve: 'CRV' };
const BAD = /\b(hack(ed|er|s)?|exploit(ed)?|drain(ed)?|stolen|insolven\w*|bankrupt\w*|collaps\w*|crash(es|ed)?|plunge[sd]?|liquidat\w*|depeg\w*|ban(s|ned)?|lawsuit|sues?|charged|fraud|halt(s|ed)? withdrawals?|delist\w*|rug ?pull)\b/i;
const dec = s => String(s || '').replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#039;|&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
function parse(xml, src) { const out = []; for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) { const it = m[1], g = tag => (it.match(new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>')) || [])[1];
  const t = Date.parse(dec(g('pubDate'))); const title = dec(g('title')); if (title && t) out.push({ t, title: title.slice(0, 160), src, link: dec(g('link')).slice(0, 300) }) } return out }
const coinsIn = s => { const f = new Set(); for (const c of COINS) if (new RegExp('\\b' + c + '\\b').test(s)) f.add(c); for (const [n, c] of Object.entries(NAMES)) if (new RegExp('\\b' + n + '\\b', 'i').test(s)) f.add(c); return [...f] };
export async function getNews(now = Date.now()) {
  let items = [];
  for (const [src, url] of FEEDS) { try { const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 ChartRoom-News' } }); if (r.ok) items = items.concat(parse(await r.text(), src)) } catch (e) {} }
  items = items.filter(x => now - x.t < 48 * 36e5).sort((a, b) => b.t - a.t).slice(0, 40);
  if (!items.length) return null;
  // Regeln (immer): schlechte Schlagzeilen der letzten 12 Std.
  const recent = items.filter(x => now - x.t < 12 * 36e5), bad = recent.filter(x => BAD.test(x.title));
  const ruleCoins = [...new Set(bad.flatMap(x => coinsIn(x.title)))];
  let ideas = [];
  let level = bad.length >= 4 ? 'gefährlich' : bad.length >= 2 ? 'erhöht' : 'normal', coins = ruleCoins, summary = bad.length ? bad.length + ' negative Schlagzeilen in 12 Std.' : 'Keine auffälligen Schlagzeilen', by = 'Regeln';
  // KI-Einschätzung (freie KI); nur übernommen, wenn sie sauberes JSON liefert
  try {
    const list = recent.slice(0, 25).map((x, i) => (i + 1) + '. ' + x.title).join('\n');
    const r = await fetch('https://text.pollinations.ai/openai', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(30000), body: JSON.stringify({ model: 'openai', private: true, messages: [
      { role: 'system', content: 'Du bist der Risiko-Wächter eines Krypto-Trading-Bots. Beurteile nur echte, akute Gefahren für Kurse (Hacks, Pleiten von Börsen, Verbote, Klagen gegen grosse Projekte, Stablecoin-Depeg, Marktcrash). Normale Kursberichte, Meinungen und Prognosen sind KEINE Gefahr. Zusätzlich: Nenne unter "ideas" NUR klare, konkrete, frische Auslöser für einen einzelnen Coin aus der Liste '+COINS.join(',')+' (z. B. ETF-Zulassung, grosse Partnerschaft, Börsen-Listing, Hack, Klage) mit Richtung und Sicherheit 0–100; Meinungen, Prognosen und allgemeine Marktberichte sind KEINE Ideen. Meist ist die Liste leer. Antworte NUR mit JSON: {"level":"normal|erhöht|gefährlich","coins":["Ticker der direkt betroffenen Coins"],"summary":"ein kurzer Satz auf Deutsch","ideas":[{"coin":"TICKER","dir":"long|short","conf":0,"n":Nummer der Schlagzeile,"why":"kurz auf Deutsch"}]}' },
      { role: 'user', content: 'Schlagzeilen der letzten 12 Stunden:\n' + list }] }) });
    if (r.ok) { const j = await r.json(); const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || ''; const o = JSON.parse((txt.match(/\{[\s\S]*\}/) || [])[0] || 'null');
      if (o && ['normal', 'erhöht', 'gefährlich'].includes(o.level)) { level = o.level; coins = [...new Set([...(Array.isArray(o.coins) ? o.coins : []).map(c => String(c).toUpperCase().replace(/USDT$/, '')).filter(c => COINS.includes(c)), ...(o.level === 'normal' ? [] : ruleCoins)])]; summary = String(o.summary || summary).slice(0, 200); by = 'KI + Regeln';
        ideas = (Array.isArray(o.ideas) ? o.ideas : []).map(x => ({ coin: String(x.coin || '').toUpperCase().replace(/USDT$/, ''), dir: x.dir === 'short' ? -1 : x.dir === 'long' ? 1 : 0, conf: +x.conf || 0, why: String(x.why || '').slice(0, 140), h: recent[(+x.n || 0) - 1] })).filter(x => COINS.includes(x.coin) && x.dir && x.conf >= 0 && x.h && now - x.h.t < 6 * 36e5).map(x => ({ coin: x.coin, dir: x.dir, conf: Math.min(100, x.conf), why: x.why, title: x.h.title, t: x.h.t, id: x.coin + ':' + x.h.t })).slice(0, 5) } } } catch (e) {}
  return { at: now, level, coins, summary, by, ideas, items: items.slice(0, 12).map(x => ({ t: x.t, title: x.title, src: x.src, link: x.link })) };
}
