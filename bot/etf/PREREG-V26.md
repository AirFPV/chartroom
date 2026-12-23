# V26 – V24 mit Nachrichten (23.12.2026, vor jeder Auswertung festgelegt)
**Daten:** GDELT DOC 2.0 (kostenlos), englische Artikel, je Tag (UTC) durchschnittlicher Ton und Anteil am Nachrichtenvolumen, ab 2017. Suchbegriffe: Nasdaq = "nasdaq" oder "stock market"; Gold = "gold price" oder "gold prices"; Bitcoin = bitcoin.
**Kein Blick nach vorn:** Der Tageswert steht um 00:00 UTC fest, V24 entscheidet danach und handelt zur nächsten US-Eröffnung. Vergleich immer nur mit den 252 Handelstagen davor (z-Wert des 3-Tage-Mittels).
**Drei Regeln, mehr nicht:**
- N1 Bremse: Ton-z unter −1 → Position dieses Markts halbiert.
- N2 Bremse nur für Gold und Bitcoin, weil der Nasdaq-Baustein absichtlich nach schlechten Tagen kauft.
- N3 Aufregung: Volumen-z über 2 → Position halbiert.
**Übernommen** wird eine Regel nur, wenn gegenüber V24 (Capital.com-Variante) die Sharpe 2018–2021 **und** 2022–2026 höher ist **und** sie besser ist als 95 % von 500 Zufallskontrollen (gleiche News-Reihe, zeitlich verschoben). Sonst bleibt V24 ohne News. Bei mehreren gilt die mit der höchsten Sharpe 2018–2026.
