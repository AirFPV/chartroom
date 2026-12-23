# V26 – V24 mit Nachrichten (23.12.2026, vor jeder Auswertung festgelegt)
**Daten:** GDELT DOC 2.0 (kostenlos), englische Artikel, je Tag (UTC) durchschnittlicher Ton und Anteil am Nachrichtenvolumen, ab 2017. Suchbegriffe: Nasdaq = "nasdaq" oder "stock market"; Gold = "gold price" oder "gold prices"; Bitcoin = bitcoin.
**Kein Blick nach vorn:** Der Tageswert steht um 00:00 UTC fest, V24 entscheidet danach und handelt zur nächsten US-Eröffnung. Vergleich immer nur mit den 252 Handelstagen davor (z-Wert des 3-Tage-Mittels).
**Drei Regeln, mehr nicht:**
- N1 Bremse: Ton-z unter −1 → Position dieses Markts halbiert.
- N2 Bremse nur für Gold und Bitcoin, weil der Nasdaq-Baustein absichtlich nach schlechten Tagen kauft.
- N3 Aufregung: Volumen-z über 2 → Position halbiert.
**Übernommen** wird eine Regel nur, wenn gegenüber V24 (Capital.com-Variante) die Sharpe 2018–2021 **und** 2022–2026 höher ist **und** sie besser ist als 95 % von 500 Zufallskontrollen (gleiche News-Reihe, zeitlich verschoben). Sonst bleibt V24 ohne News. Bei mehreren gilt die mit der höchsten Sharpe 2018–2026.

## Nachtrag, vor jeder Auswertung: andere Quelle
GDELT hat alle Anfragen gesperrt, es gab kein einziges Ergebnis. Neue Quellen:
- **Nasdaq und Gold:** Daily News Sentiment Index der Fed San Francisco (24 US-Zeitungen, ab 1980), verwendet mit 8 Kalendertagen Verzug, weil er nur wöchentlich erscheint.
- **Bitcoin:** Crypto Fear & Greed Index von alternative.me (ab Februar 2018). Er misst Stimmung aus mehreren Quellen, nicht nur Nachrichten.
**Zwei Regeln, mehr nicht:** N1 = Stimmung-z (252 Handelstage) unter −1 → Position halbiert, alle Märkte. N2 = nur Gold und Bitcoin. N3 entfällt (kein Volumen).
**Übernommen** nur, wenn die Sharpe 2000–2012 **und** 2013–2026 höher ist als bei V24 **und** besser als 95 % von 500 zeitlich verschobenen Zufallskontrollen.
