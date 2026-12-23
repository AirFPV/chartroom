# Bericht V23: Suche nach 70 % Trefferquote und 25 % pro Jahr (Stand 23.12.2026)

## 1. Ergebnis

- **Trefferquote ≥ 70 %: erreicht.** V23 kommt auf 70,5 % in der Prüfung und 73,7 % in der Auswahl.
- **Rendite ≥ 25 % pro Jahr: nicht bestätigt.** In der Auswahl 2016–2026 waren es 26,1 %, in der Prüfung 2000–2015 nur **12,4 %**. Über alle 27 Jahre sind es 17,6 %.
- Damit ist die Prüfung nicht bestanden. V23 hat aber die höchste Rendite aller bisher geprüften Versionen, bei höherem Risiko (Rückgang bis 39 %, zweifacher Hebel).

## 2. Was getestet wurde

12'712 Regeln, vorab festgelegt (Commit b68fc4b) und alle gespeichert:

- **Rücksetzer kaufen:** QQQ und SPY, mit Hebel 1×, 2× und 3×, dazu Bitcoin.
- **Trend mit Gewinnmitnahme:** dieselben Märkte.
- **Rücksetzer über 13 ETFs** gleichzeitig, ohne Hebel.

Ausgewählt wurde nur auf 2016–2026. Die Gewinner wurden eingefroren (Commit 6e61dbc) und danach genau einmal auf 2000–2015 geprüft.

## 3. Die Regel V23

Signale aus QQQ, gehandelt wird QLD (Nasdaq-100 mit 2× Hebel). Kein Kredit, 100 % des Kontos je Trade.

1. **Kaufen** zur nächsten Eröffnung, wenn QQQ in den untersten 30 % seiner Tagesspanne schliesst und über dem 200-Tage-Durchschnitt liegt.
2. **Verkaufen** bei +4 %, sonst wenn RSI(2) über 70 steigt oder nach 20 Handelstagen.
3. Kein Stopp.

## 4. Zahlen zu V23

Basis: 10'000 USD, 0,35 USD + 0,02 % je Order.

| Zeitraum | Rendite pro Jahr | Trefferquote | Trades | grösster Rückgang | Sharpe |
|---|---|---|---|---|---|
| Auswahl 2016–2026 | 26,1 % | 73,7 % | 300 | −24,2 % | 1,06 |
| **Prüfung 2000–2015** | **12,4 %** | **70,5 %** | 390 | −39,3 % | 0,56 |
| Alles 2000–2026 | 17,6 % | 72,0 % | 689 | −39,3 % | 0,74 |
| QQQ halten 2000–2026 | 8,2 % | – | 1 | −83,0 % | 0,43 |
| V20-H1 2000–2026 | 8,0 % | 29,5 % | 88 | −33,9 % | 0,61 |

- Durchschnittlicher Gewinn 2,3 %, durchschnittlicher Verlust 3,6 % (Prüfung). Die Verluste sind also grösser als die Gewinne.
- 19 von 27 Jahren im Plus. Schlechtestes Jahr 2008 mit −26 %, bestes 2020 mit +183 %.
- **Ohne das Jahr 2020** wären es 2016–2026 nur rund 16 % pro Jahr.
- Mit dem echten QLD gerechnet: 26,0 % (2016–2026) und 11,5 % (Juli 2006–2015). Die Nachbildung ist also brauchbar.

## 5. Warum 25 % nicht belegt sind

- **Zufallstreffer:** 421 von 10'992 ETF-Regeln erreichten 2016–2026 beide Ziele. Davon schafften es **3** auch 2000–2015, alle mit 3× Hebel und Rückgängen von **65 bis 92 %**.
- Die 421 Treffer brachten in der Prüfung im Median nur 8 % pro Jahr bei 84 % Rückgang. 80 davon verloren Geld.
- Mit einem Rückgang von höchstens 25 % erreichte 2000–2015 **keine einzige** der 10'992 Regeln beide Ziele.
- **Statistik für V23:** 90-%-Bereich 10 bis 26 % pro Jahr. Die Chance auf mindestens 25 % pro Jahr über 10 Jahre liegt bei 18 %. Diese Schätzung ist eher zu gut, weil sie die Auswahljahre enthält.

## 6. Schwächen von V23

| Test | Rendite pro Jahr | Trefferquote | Rückgang |
|---|---|---|---|
| 2000–2026, höhere Kosten (0,70 USD + 0,10 %) | 12,8 % | 70,8 % | −40 % |
| 2000–2026, 1 Tag zu spät | 11,4 % | 68,9 % | −56 % |
| 50-USD-Konto, 2016–2026 (1 % je Order) | **−26 %** | 41,7 % | −97 % |
| Nasdaq-100 1986–1999 | **−4,9 %** | 66,5 % | −90 % |
| DAX 2000–2026 | −0,6 % | 65,6 % | −78 % |
| Nikkei 2000–2026 | 0,6 % | 61,6 % | −72 % |

Auf dem S&P 500 (2×) brachte dieselbe Regel 13,9 % pro Jahr in der Auswahl, aber nur 3,9 % in der Prüfung. Überzeugend ist sie also nur am Nasdaq seit 2000. Das spricht gegen ein allgemeingültiges Muster.

Ohne Hebel (QQQ 1×, Ziel 2 %) bringt V23 6,9 % pro Jahr in der Prüfung und 13,2 % in der Auswahl, bei 21 % Rückgang. Der Mehrertrag stammt demnach vor allem aus dem Hebel. Bei den drei Indizes sind Eröffnungskurse ungenau und Dividenden fehlen teils, der Vergleich ist deshalb grob.

## 7. Die anderen Spuren

- **Ohne Hebel:** Der Gewinner (gleicher Einstieg ohne Trendfilter, QQQ 1×) brachte in der Prüfung 12,3 % pro Jahr bei 69,1 % Trefferquote und 55 % Rückgang. Knapp nicht bestanden, weil 70 % verlangt waren.
- **Bitcoin:** Keine der 1'720 Regeln erreichte 2019–2026 beide Ziele. Am nächsten kam „über SMA150, Gewinnmitnahme 5 %“ mit 24,9 % pro Jahr und 77,9 % Trefferquote, aber 50 % Rückgang.

## 8. Was das bedeutet

- Eine **hohe Trefferquote ist leicht:** 5'925 von 10'992 Regeln schafften 70 %. Sie sagt fast nichts über den Gewinn aus.
- **25 % pro Jahr** gab es verlässlich nur mit 3× Hebel und Rückgängen, die 65 bis 92 % des Kontos vernichten.
- Ehrliche Erwartung für V23: etwa **12 % pro Jahr** mit Rückgängen um 40 %. Mehr ist möglich, aber nicht belegt.
- Für ein 50-CHF-Konto ist V23 ungeeignet, die Gebühren fressen alles auf.

## 9. Paper Trading

- **V23 läuft seit 23.12.2026** eingefroren im Chart-Room-Workflow mit 10'000 USD Spielgeld, neben V20-H1 und k1-0. Zweck: Beobachtung mit Kursen, die noch niemand kennt.
- Aktuell keine Position, weil QQQ unter dem 200-Tage-Durchschnitt liegt.
- Kontrolle: Python und Node ergeben auf Testkursen dieselbe Kontokurve (129 Trades).
- Zwischenblick am 23.6.2027 (nur Fehlerkontrolle). Auswertung nach 24 Monaten oder 60 Trades, je nachdem was später kommt.

## 10. Grenzen

- Yahoo-Tageskurse. Gehebelte ETFs vor 2006 sind nachgebildet (Korrelation zu den echten ETFs 0,996 bis 0,999).
- Nicht enthalten: Steuern, Quellensteuer, Wechselkurs CHF/USD, Zins auf Bargeld.
- Ob QLD und QQQ von der Schweiz aus bei IBKR kaufbar sind, ist nicht geprüft.
- 2000–2015 und 2016–2026 sind jetzt auch für Rücksetzer-Regeln verbraucht.

## 11. Reproduktion

In `strategies/V23/`, mit Internet, numpy und numba:

```
python3 v23.py fetch     # Kurse laden
python3 test_v23.py      # Technik-Test: kein Gewinn auf Zufallskursen, kein Blick in die Zukunft
python3 v23.py dev       # Auswahl 2016–2026
python3 v23.py hold      # Prüfung 2000–2015
python3 v23info.py       # Zusatzangaben
```

Alle 12'712 Versuche stehen in `reports/v23_register_entwicklung.csv.gz` und `reports/v23_register_pruefung.csv.gz`.
