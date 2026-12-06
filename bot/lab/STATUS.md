# Fortsetzungsstand Forschungslabor (6.12.2026)

## Erledigt
- Grundlage geprüft: Tageswert inkl. offener Positionen, Shorts nur mit Perpetual + Funding, Einstieg zur Eröffnung nach dem Signal,
  historische Coin-Auswahl inkl. Delistings und Strukturbrüchen, Kosten. Neu gefunden: **Fehler F1** (rückwirkende Einstiege beim Nachholen).
- Eigener Simulator `bot/lab/sim.mjs` (korrigiert; Engine-Verhalten optional nachbildbar), Walk-Forward `wf.mjs`, Daten `data.mjs` mit Zwischenspeicher.
- Runden R0–R3 (9 Hypothesen-Varianten-Gruppen, 24 Labor-Varianten) im Register `REGISTER.md`, Ergebnisse im Branch `lab-result`.
- Kandidat k1-0 eingefroren und im Paper-Betrieb.

## Offene Einschränkungen
- Shorts werden mit Spot-Kursen gerechnet (Perpetual-Kurse nicht geladen); Abweichung meist klein, nicht gemessen.
- Stopps werden zum Stoppkurs gefüllt (+0.05 % Slippage), ausser bei Kurslücken zur Eröffnung; in schnellen Märkten wäre es schlechter.
- Mischungen (H5/H7) bei 25 % Rückgang nur per Skalierung der Tagesrenditen genähert.
- Die Nachbildung der Engine ist für PIT nicht exakt (U40 exakt).
- r1-0 läuft unverändert mit Fehler F1 weiter (eingefroren).

## Nächste Schritte
1. Paper-Vergleich laufen lassen; keine Änderungen an k1-0, r1-0, v2-1.0, legacy-1.0.
2. Zwischenblick 6.6.2027 (nur Kontrolle auf Fehler, keine Auswahl).
3. Auswertung frühestens 6.12.2027 oder nach 100 Trades je Bot: Paper-Ergebnisse gegen die Backtest-Erwartung (k1-0: ≈ 8 %/J bei 0.5 % Risiko, Rückgang ≈ 11 %).
4. Neue Hypothesen nur mit neuen Daten oder neuer Datenart (z. B. Perpetual-Kurse, Orderbuch, zeitlich saubere News) – nicht weiter auf den Entwicklungsdaten.
