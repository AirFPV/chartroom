# V20-H1 – eingefroren 23.12.2026 (Kandidat für prospektives Paper Trading)
Markt QQQ, nur Long, Cash-Konto, kein Hebel.
1. Täglich nach Handelsschluss: Ist der Schluss > Durchschnitt der letzten 200 Schlusskurse (inkl. heute)?
   Nein → Ziel 0 % (alles verkaufen zur nächsten Eröffnung).
2. Ja → Zielgewicht w = min(1; 20 % / realisierte Volatilität der letzten 20 Tage, annualisiert mit √252, log-Renditen).
   Aus Cash: sofort mit w einsteigen (nächste Eröffnung).
   Bereits investiert: w nur am letzten Handelstag der ISO-Woche neu setzen und nur, wenn |w − aktuell| > 10 Prozentpunkte.
3. Orders zur nächsten regulären Eröffnung (z. B. MOO/OPG). Keine Stops, keine Ziele.
Prospektiver Test: Start 23.12.2026. Zwischenblick nach 6 Monaten (nur Fehlerkontrolle), Auswertung nach 36 Monaten.
Kriterien (vorab): CAGR > V18 und > 0 im Stress, max. Rückgang ≤ 20 %; Vergleich mit QQQ halten und V13.
Keine Änderung während der Prüfphase. Verbesserungen nur als neue Version (V21 …).
