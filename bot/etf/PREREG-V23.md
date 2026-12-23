# V23 – Vorregistrierung (23.12.2026, vor jeder Auswertung)

**Auftrag:** Trefferquote ≥ 70 % **und** Rendite ≥ 25 % pro Jahr. Breite Suche, aber ehrliche Prüfung.

## Daten
- Entwicklung (Auswahl): 2016 bis 2026. Prüfung: 2000 bis 2015. Für Rücksetzer-Regeln wurde 2000–2015 in diesem Projekt noch nie benutzt, für Trend-Regeln schon zweimal.
- Bitcoin: Entwicklung 2019 bis 2026, Prüfung April 2015 bis 2018 (im Projekt unbenutzt).
- Yahoo-Tageskurse, um Ausschüttungen bereinigt. Gehebelte ETFs (2×, 3×) werden für alle Jahre nachgebildet: Hebel × Tagesrendite − Finanzierung (Hebel − 1) × (Geldmarktzins + 0,4 %) − 0,95 % Gebühr pro Jahr. Die Nachbildung wird gegen echte TQQQ, QLD, UPRO und SSO geprüft.

## Ausführung und Kosten
- Signal am Schluss, Handel zur nächsten Eröffnung. Gewinnziele als vorab gelegte Limit-Order, Stopps mit 0,05 % Slippage, bei Kurslücken zur Eröffnung. Treffen beide am selben Tag, zählt der Stopp.
- 10'000 USD Startkapital wie bei den Paper-Bots (bei 1'000 USD würden Mindestgebühren häufiges Handeln stark verzerren), 0,35 USD + 0,02 % je Order (Bitcoin 0,15 %), Bargeld ohne Zins. Stress: 0,70 USD + 0,10 % (Bitcoin 0,30 %) und 1 Tag Verzug. Zusätzlich 50-USD-Konto mit 1 % je Order für die Gewinner.
- Nur Long, kein Kredit. Hebel nur über ETFs, also nie mehr Verlust als Einsatz.
- Trefferquote = Anteil der Trades mit Gewinn nach Kosten.

## Suchraum (alle Versuche werden gespeichert)
- **R – Rücksetzer kaufen** (QQQ, SPY; Hebel 1/2/3): Einstieg RSI(2) < 5/10/15/20/30, Tagesschluss im untersten 10/20/30 % der Tagesspanne, 2/3/4 Verlusttage in Folge oder Schluss 1/1,5/2 Standardabweichungen unter SMA20. Filter: ohne oder über SMA200. Ausstieg: Schluss > SMA5, Schluss > Vortageshoch, RSI(2) > 70 oder keiner. Gewinnziel: keins/2/3/5 % × Hebel. Zeitlimit 10/20 Tage. Stopp: keiner oder 5 % × Hebel.
- **T – Trend mit Gewinnmitnahme** (QQQ, SPY; Hebel 1/2/3): investiert über SMA100/150/200/250, Gewinnmitnahme bei 3/5/10/15/20 % × Hebel, danach Neueinstieg, Stopp keiner oder 10 % × Hebel. Hinweis: Das erhöht die Trefferquote vor allem optisch.
- **M – Rücksetzer über 13 ETFs** (SPY, QQQ, IWM, EFA, 9 US-Sektoren, ohne Hebel): Einstiege und Filter wie R, 1/2/3/5 Plätze, tiefster RSI(2) zuerst.
- **B – Bitcoin:** R und T ohne Hebel.

## Auswahl, nur auf der Entwicklung
Gemeinsam: CAGR in beiden Hälften und im Stress positiv. Gegen Glückstreffer zählt der **Median aus der Variante und ihren direkten Nachbarn** (eine Zahl einen Schritt verändert).
- **Spur 1 – das Ziel:** ETFs, Trefferquote ≥ 70 %, CAGR ≥ 25 %, ≥ 50 Trades. Gibt es Varianten mit Rückgang ≤ 25 %, nur diese, sonst alle. Gewinner: höchster Nachbar-Median der Calmar-Ratio.
- **Spur 2 – ohne Hebel:** Hebel 1, Trefferquote ≥ 70 %, ≥ 50 Trades, Rückgang ≤ 25 %. Gewinner: höchster Nachbar-Median der CAGR.
- **Spur 3 – Bitcoin:** Trefferquote ≥ 70 %, CAGR ≥ 25 %, ≥ 30 Trades. Gewinner wie Spur 1.

## Prüfung (je Spur genau ein Gewinner, erst nach dem Einfrieren)
- Spur 1 und 3 **bestanden**, wenn im Prüfzeitraum Trefferquote ≥ 70 % **und** CAGR ≥ 25 %.
- Spur 2 **bestanden**, wenn Trefferquote ≥ 70 %, CAGR höher als V20-H1 im selben Zeitraum und CAGR im Stress positiv.
- Danach zur Information: Wie viele aller Varianten erreichen das Ziel in der Entwicklung, in der Prüfung und in beiden? Eine Variante, die erst dadurch auffällt, ist rückblickend gefunden und gilt **nicht** als bestätigt.
- Keine weitere Runde.
