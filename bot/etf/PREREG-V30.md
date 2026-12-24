# V30 – Vorlauf des Nasdaq und Gegenläufer (vor der Auswertung festgelegt, 24.12.2026)

**Frage 1 (Vorlauf):** Schliesst der Nasdaq-100 am Tag t im Plus, gewinnen dann Technik-Aktien in Europa/Asien am nächsten Handelstag?
- Signal: Tagesrendite ^NDX > 0 (Nebenwert: > +1 %). Kauf zur nächsten Eröffnung der Zielbörse (Datum > t), Verkauf zum Schluss desselben Tages. Kosten 0,10 % je Kauf+Verkauf.
- Körbe (gleich gewichtet): Europa ASML.AS, ASM.AS, BESI.AS, SAP.DE, IFX.DE; Japan 8035.T, 6857.T, 6758.T, 9984.T; USA AAPL, MSFT, NVDA, AMD, INTC (nächster US-Tag).
- Getrennt ausgewiesen: Kurssprung über Nacht (Vortagesschluss → Eröffnung, nicht handelbar) und Eröffnung → Schluss (handelbar).
- **Bestanden**, wenn der handelbare Teil nach Kosten in 2005–2015 UND 2016–2026 im Schnitt > 0 ist, jeweils mit t > 2.
- Einschränkung: Die Aktien sind heutige Gewinner, das schönt das Ergebnis.

**Frage 2 (Gegenläufer):** Korrelation des QQQ mit PSQ, GLD, TLT, UUP; Mischungen 50/50 (monatlich ausgeglichen).

**Frage 3 (Paare):** KO/PEP, V/MA, XOM/CVX, QQQ/SPY, GLD/GDX. z-Wert des log-Verhältnisses über 60 Tage; |z| > 2 → Gegenposition (halb Kauf, halb Leerverkauf) ab dem nächsten Schluss, Ende bei Vorzeichenwechsel. Kosten 0,05 % je Seite und Wechsel, ohne Leihgebühr. **Bestanden**, wenn der Durchschnitt aller fünf Paare in beiden Zeiträumen nach Kosten Sharpe > 0,5 hat.

Kein Hebel, kein Nachbessern nach der Auswertung, kein Bot wird verändert.
