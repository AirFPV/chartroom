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
