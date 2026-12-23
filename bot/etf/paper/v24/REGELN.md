# V24 – eingefroren 23.12.2026 (Paper Trading, Spielgeld)
**Status:** im Rückblick 2000–2026 über 25 % pro Jahr, aber auf bereits bekannten Daten entwickelt. Bestätigen kann das nur die Zukunft.
Drei Bausteine, Entscheid nach US-Börsenschluss, Handel zur nächsten US-Eröffnung, nur Long.
1. **Nasdaq-Rücksetzer:** Mittel aus vier Teilsignalen auf QQQ, jeweils nur über dem 200-Tage-Durchschnitt: Schluss in den untersten 20 % der Tagesspanne; RSI(2) < 10; drei Verlusttage in Folge; Schluss mehr als 1 Standardabweichung unter dem 20-Tage-Durchschnitt. Jedes Teilsignal endet, wenn RSI(2) über 70 schliesst oder nach 20 Handelstagen.
2. **Gold-Trend:** Anteil der Durchschnitte 50/100/150/200 Tage, über denen GLD schliesst.
3. **Bitcoin-Trend:** wie Gold, mit Bitcoin an US-Handelstagen (Tagesschluss 00:00 UTC).
**Grösse:** Engagement = Signal × Ziel-Volatilität / Volatilität der letzten 20 Tage. Ziel: Nasdaq 40 %, Gold 20 %, Bitcoin 20 %. Höchstens 3× / 2× / 1× des Kontos. Neu gesetzt nur bei mehr als 20 % Abweichung oder Signalwechsel.
**Risikostufe:** IBKR 0,75, Capital.com 1,0 (Faktor auf alle Engagements).
**IBKR (Cash-Konto, kein Kredit):** TQQQ (3×), UGL (2×), IBIT (1×), Summe höchstens 98 % des Kontos.
**Capital.com (CFD):** US100, Gold, Bitcoin. Übernacht-Finanzierung (Zins + 4 %) auf US100 und Gold. Bitcoin mit Hebel 1:1. Margin höchstens 80 %.
Auswertung nach 24 Monaten, Zwischenblick am 23.6.2027 nur zur Fehlerkontrolle. Bis dahin keine Änderung.
Abbruch: Fällt das Konto mehr als 40 % (IBKR) oder 57 % (Capital.com) unter den Höchststand, gilt V24 als gescheitert (schlechteste 5 % der simulierten 10-Jahres-Verläufe).
