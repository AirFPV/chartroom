# Forschungsregister – Chart Room Auto-Trader (70-%-Ziel)

Alle Versuche, auch die erfolglosen. Jede Runde wird **vor** dem Lauf hier festgelegt (Commit-Zeit = Festlegungszeit).
Alle historischen Daten 2017–2026 sind **Entwicklungsdaten** (mehrfach benutzt). Unbenutzte historische Daten gibt es nicht mehr.
Unberührt ist nur der Paper-Betrieb ab dem 6.12.2026.

Zählung der bisher auf diesen Daten bewerteten Strategie-Varianten (für den Mehrfachtest-Abschlag): vor dem Labor ≈ 70
(Audit 30, Klärung 18, Forschung Diagnose/Test/ABC ≈ 22).

## Bestätigte Fehler

| Nr. | Fehler | Wirkung | Status |
|---|---|---|---|
| F1 | `step()` der Engine holt nach längerer Pause eines Coins die verpassten Kerzen nach und eröffnet dabei Positionen rückwirkend zu alten Kursen. Kehrt ein Coin wegen einer Kursrally in die Volumen-Top-40 zurück, „kauft“ der Backtest die Rally im Nachhinein. | PIT, v2 ohne Not-Aus: +8.9 % (mit Nachholen) → +5.8 % (korrigiert); r1-0-Regeln: +9.1 % → +4.8 %. U40 nicht betroffen (feste Liste). Alle PIT/IND-Ergebnisse vom 6.12. (r1-0-Wahl, A/B/C-Diagnose) sind dadurch zu hoch. | Im Labor-Simulator korrigiert (catchup:false). Eingefrorene Bots und r1-0 unverändert; r1-0 kann live bei Rückkehr eines Coins ebenso rückwirkend handeln. |

## R0 – Grundlage und Ertragsquellen (6.12.2026, Commit 28e2af7)

Keine Hypothese, nur Messung. Ergebnis (korrigierte Basis: v2-Regeln, PIT, ohne Not-Aus): CAGR +5.8 %, max. Rückgang 15.6 %, Sharpe 0.68, 676 Trades.
- Long +77.8 R (Ø +0.15 R, KI 0.00–0.31), Short +16.2 R (Ø +0.09 R, KI −0.13–0.32).
- Verpasste Signale (Grenze „3 je Richtung“): Longs Ø +0.17 R (KI 0.09–0.25, n 1524) – so gut wie ausgeführte Trades; Shorts Ø −0.15 R (n 1397).
- Beste 1 % der Trades = 55 % des Ertrags; ohne die besten 20 Trades negativ. Längste Verlustserie 15 Trades.
- Trades 1–3 Tage Ø −0.39 R; 11–59 Tage Ø +0.7 bis +1.0 R. 2022–2025 nahe null.
- Durchschnittlich nur 10 % des Kontos investiert.

## R1 – drei Hypothesen (festgelegt 6.12.2026 vor dem Lauf)

Basis B0: v2-Regeln, PIT, korrigiert, ohne Not-Aus, 0.5 % Risiko, Kosten 0.15 % je Seite + Funding.
Referenzen: r1-0-Regeln (Not-Aus 30 Tage), Bitcoin halten, Bitcoin über MA200.

- **H1 Kapazität für Longs** (aus R0: verpasste Longs so gut wie ausgeführte, Shorts schwach): nur Long, max. Positionen ∈ {5, 10, 15}, je Richtung = max. Positionen, Gesamtrisiko = Positionen × 1.2 %.
- **H2 Trends länger halten** (aus R0: lange Trades tragen den Ertrag): Nachziehen ∈ {2, 3, 4} ATR × max. Haltedauer ∈ {60, 180} Tage.
- **H3 Relative Stärke** (andere Ertragsquelle): wöchentlich die 5 stärksten Coins der PIT-Auswahl nach Rendite über lb ∈ {30, 60, 90} Tage, nur Long, nur bei BTC über MA200, Stopp 3 ATR, Ausstieg bei Rang > 10.

Bewertung (für alle gleich):
1. Walk-Forward je Hypothese: Für jedes Testjahr 2021–2026 die Variante mit bester Calmar-Zahl auf 2019 … Vorjahr wählen; zusammengesetzte Kurve 2021–2026 gegen B0 im selben Zeitraum.
2. Gleiches Risiko: CAGR bei 25 % max. Rückgang (Risiko je Trade skaliert) für die zuletzt gewählte Variante und B0.
3. Kosten-Stress 0.25 % je Seite; Abhängigkeit von den besten 20 Trades; Jahre einzeln.
4. Mehrfachtest-Abschlag: Deflated Sharpe Ratio mit N = 70 + Zahl der Labor-Varianten.
5. „Vielversprechend“ nur, wenn Walk-Forward-Calmar über B0 liegt UND CAGR bei 25 % Rückgang über B0 liegt UND der Vorteil den Kosten-Stress übersteht. Ein Nachweis künftiger Überlegenheit ist damit nicht verbunden (Entwicklungsdaten).

### R1 – Ergebnis (Lauf 6.12.2026, Branch lab-result, `lab/r1.txt`)

| Variante | CAGR | max. Rückgang | Sharpe | Walk-Forward 2021–26 | CAGR bei 25 % Rückgang | ohne beste 20 Trades | Urteil |
|---|---|---|---|---|---|---|---|
| B0 Basis | +5.8 % | 15.6 % | 0.68 | +3.5 % / 15.6 % | 10.7 % | – | Referenz |
| r1-0-Regeln (korrigiert) | +4.8 % | 21.3 % | 0.58 | – | – | – | schlechter als B0 |
| H1 Long, 10 Pos. (WF-Wahl) | +11.0 % | 24.7 % | 0.78 | +3.6 % / 26.3 % | 11.2 % | +44 R | nicht vielversprechend |
| H2 Trail 3, max 60 (WF-Wahl) | +8.2 % | 13.1 % | 0.90 | +4.7 % / 14.1 % | 15.6 % | −11 R | vielversprechend (nach Regel) |
| H3 RS 30 Tage (WF-Wahl) | +8.2 % | 10.4 % | 1.00 | +1.7 % / 10.4 % | 18.8 % | −26 R | nicht vielversprechend (WF schwach, 2020 trägt alles) |
| Bitcoin halten | +35.8 % | 76.6 % | 0.81 | – | – | – | Referenz |

Getestete Varianten in R1: 14 → Zählung 84.

## R2 – drei Hypothesen (festgelegt 6.12.2026 vor dem Lauf)

Referenzen: B0 und H2* (Trail 3, max 60 Tage).
- **H4 Kapazität + Halten**: H2* nur Long, max. Positionen ∈ {5, 10} (je Richtung gleich, Gesamtrisiko Positionen × 1.2 %).
- **H5 Zwei Ertragsquellen mischen**: tägliche Mischung der Kontoverläufe H2* und H3 (RS 30 Tage), Gewichte Trend/RS ∈ {50/50, 70/30}; jede Teilstrategie mit eigenem halben bzw. anteiligen Kapital. Gleiches Risiko über Skalierung der Tagesrenditen (Näherung).
- **H6 Aufstocken**: H2* plus Zusatzeinheit je weiterem 1 ATR Gewinn, je 50 % des Grundrisikos, max. Zusatzeinheiten ∈ {1, 2}, Gesamtrisiko-Grenze gilt.

Bewertung wie R1 (Walk-Forward je Hypothese, CAGR bei 25 % Rückgang, Kosten-Stress 0.25 %, beste 20 Trades, DSR mit N = 84 + R2-Varianten).
„Vielversprechend“ zusätzlich nur, wenn besser als H2* (nicht nur als B0).

### R2 – Ergebnis (Lauf 6.12.2026, `lab/r2.txt`)

| Variante | CAGR | max. Rückgang | Sharpe | Walk-Forward 2021–26 | bei 25 % Rückgang | ohne beste 20 | Urteil |
|---|---|---|---|---|---|---|---|
| H2* Trail 3 (Referenz) | +8.2 % | 13.1 % | 0.90 | +5.1 % / 13.1 % | 15.6 % | −11 R | – |
| H4 Trail 3, Long, 10 Pos. | +12.2 % | 27.2 % | 0.80 | +5.0 % / 26.0 % | 11.2 % | +32 R | nicht vielversprechend |
| H5 Mischung Trend/RS 50/50 | +8.4 % | 10.8 % | 1.20 | +4.8 % / 11.8 % | 20.7 % (Näherung) | +55 R | vielversprechend |
| H6 Aufstocken max 2 | +11.6 % | 16.3 % | 0.97 | +7.8 % / 17.1 % | 17.7 % | −31 R | vielversprechend |

Korrelation Trend/RS (Tagesrenditen): 0.24. Varianten in R2: 6 → Zählung 90.

## R3 – zwei Hypothesen (festgelegt 6.12.2026 vor dem Lauf, letzte Runde auf diesen Daten)

Referenzen: H6* (Trail 3, Aufstocken max 2), H5* (Mischung 50/50).
- **H7 Kombination**: tägliche Mischung H6* / RS 30 Tage, Gewichte ∈ {50/50, 70/30}.
- **H8 Exposition nach Marktphase** (aus R0: Longs etwas besser bei BTC über MA200, KI überlappen): H6* mit Risiko-Faktor (BTC über / unter MA200) ∈ {1.5 / 0.5, 1 / 0}.

Bewertung wie R2; „vielversprechend“ nur, wenn besser als die bessere der beiden Referenzen.
Danach Kandidatenwahl: höchste CAGR bei 25 % Rückgang unter den vielversprechenden Varianten, mit Walk-Forward-Calmar ≥ Referenzen. Keine weiteren Runden auf denselben Daten.

### R3 – Ergebnis (Lauf 6.12.2026, `lab/r3.txt`)

| Variante | CAGR | max. Rückgang | Sharpe | Walk-Forward 2021–26 | bei 25 % Rückgang | Urteil |
|---|---|---|---|---|---|---|
| H6* Aufstocken (Referenz) | +11.6 % | 16.3 % | 0.97 | +8.1 % / 16.3 % | 17.7 % | – |
| H5* Mischung 50/50 (Referenz) | +8.4 % | 10.8 % | 1.20 | +4.2 % / 10.8 % | 20.7 % (Näherung) | – |
| H7 Aufstocken/RS 50/50 | +10.1 % | 12.2 % | 1.23 | +6.6 % / 13.8 % | 21.9 % (Näherung) | nicht vielversprechend (WF-Calmar 0.48 < 0.50) |
| H8 Phase 1.5/0.5 | +14.1 % | 26.0 % | 0.93 | +11.1 % / 26.0 % | 13.4 % | nicht vielversprechend (höheres Risiko, nicht besser je Risiko) |
| H8 Phase 1/0 | +7.7 % | 18.4 % | 0.77 | – | – | nicht vielversprechend |

Varianten in R3: 4 → Zählung 94. Keine weiteren Runden auf diesen Daten.

## Kandidatenwahl (Regel aus R3)

Vielversprechend waren H2 (R1), H5 und H6 (R2). Höchste CAGR bei 25 % Rückgang: **H5 Mischung Trend (Trail 3) / Relative Stärke 50/50** (≈ 20.7 %, Näherung über Skalierung der Tagesrenditen).
H6 (Aufstocken) hatte die bessere Walk-Forward-Rendite (+7.8 % gegen +4.8 %), aber die Regel entscheidet über CAGR bei 25 % Rückgang. H7 lag knapp unter der Regel und wurde nicht gewählt.

Eingefroren als **k1-0** (`bot/lab/paper/k1-0/`, Prüfsummen, eigener Runner `bot/paper-lab.mjs`), ohne Fehler F1, Paper-Start 6.12.2026.
Risiko im Paper-Betrieb: 0.5 % je Trade (wie getestet). Eine höhere Rendite durch höheres Risiko wird nur gerechnet, nicht gehandelt.

## Stand zum 70-%-Ziel

- **A (Entwicklungsdaten):** nicht erreicht. Bestes Ergebnis bei 25 % Rückgang ≈ 22 % CAGR (H7, Näherung); 70 % gäbe es nur mit Rückgängen weit über 25 % (H1 mit 3 % Risiko: 34 % CAGR bei 74 % Rückgang).
- **B (unbenutzte historische Daten):** nicht prüfbar – es gibt keine unbenutzten historischen Daten mehr.
- **C (prospektiver Paper-Betrieb):** läuft seit 6.12.2026 (k1-0 neben legacy-1.0, v2-1.0, r1-0). Erste Auswertung frühestens 6.12.2027 oder nach 100 Trades je Bot.
