# V27 – lernendes System im Zeitraffer (23.12.2026, vor jeder Auswertung festgelegt)
**Idee:** Das System startet ohne Wissen über Märkte und Strategien und läuft Tag für Tag durch die Geschichte. Am letzten Handelstag jedes Monats lernt es aus allem, was bis dahin passiert ist, und verteilt das Risiko für den nächsten Monat neu.
**Märkte:** nur real handelbare Fonds ab ihrem echten Startdatum (17 Aktienmärkte, 2 Anleihen, 1 Immobilien, 7 Rohstoffe, 5 Währungen) und 13 Coins.
**Sieben Strategien aus der Forschung, übliche Werte, nichts angepasst:** Rücksetzer (wie V24), Trend nur Long (wie V24), 12-Monats-Trend Long/Short, Monatswechsel, stärkste gegen schwächste Märkte (12 Monate ohne den letzten), Halten mit gleichbleibender Schwankung, Winterhalbjahr (November bis April).
**Lernen:** Baustein ab 3 Jahren eigener Historie. Bisherige Sharpe wird Richtung null geschrumpft: T / (T + 10 Jahre). Negative Bausteine bekommen nichts.
**Kosten:** wie Capital.com, Zins + 4 % pro Jahr aufs Engagement, 0,03 % je Umsatz (Coins 0,1 %, ohne Finanzierung).
**Risiko:** Ziel-Schwankung 25 % pro Jahr aus den letzten 252 Tagen, Gesamtengagement höchstens 6×.
**Drei Varianten:** L0 = alle gleich, kein Lernen. L1 = Gewicht nach geschrumpfter Sharpe. **L2 (Hauptergebnis)** = wie L1, berücksichtigt aber, wie unabhängig die Bausteine sind (Ridge, Korrelation + Einheitsmatrix).
**Bestanden**, wenn L2 2005–2015 **und** 2016–2026 eine höhere Sharpe hat als der Blindtest V25-A (0,07 und 0,82) und 2005–2026 mehr als 10,5 % pro Jahr bringt.
**Rest-Vorwissen:** Die sieben Strategien und die heute noch gelisteten Coins sind aus heutiger Sicht gewählt.
