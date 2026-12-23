# Bericht V21 und V22 (Stand 23.12.2026)

## 1. Ergebnis

- **V21 und V22 sind gebaut und getestet. Beide haben die vorab festgelegte Prüfung nicht bestanden.** V20-H1 bleibt der Kandidat.
- **Ehrliche Rendite über 27 Jahre (2000–2026):** V20-H1 8,0 %, V21 7,8 %, V22 8,8 % pro Jahr. QQQ halten brachte 8,2 %, aber mit 83 % Rückgang.
- **Korrektur zu V20-H1:** Die zuvor genannten 14,7 % pro Jahr gelten nur für 2017–2026, ein sehr gutes Jahrzehnt für Technologieaktien. 2000–2015 waren es 4,4 % pro Jahr bei 34 % Rückgang.

## 2. Schutz vor Overfitting

1. Regeln, Auswahl und Bestehensgrenze standen vor jedem Lauf öffentlich im Repo (Commits 3f46590, 02b924c, 990df50).
2. Es gab keine Parametersuche: drei Hypothesen für V21, eine für V22.
3. Ausgewählt wurde nur auf 2016–2026, geprüft auf 2000–2015. Diese Jahre kamen in V12–V20 nicht vor.
4. Nach dem Prüflauf wurde nichts angepasst.

Einschränkung: Dass Trendfilter und Gold 2000–2012 halfen, ist allgemein bekannt. Für V22 wurde der Prüfzeitraum ausserdem zum zweiten Mal benutzt.

## 3. Die neuen Versionen

- **V21 (Variante B):** QQQ, Gewicht nach vier Trendlängen (100, 150, 200, 250 Tage) statt nur einer, Volatilitätsziel 20 %, Entscheidung einmal pro Woche.
- **V22 (Variante A):** V20-H1. Was nicht in QQQ steckt, geht je zur Hälfte in Gold (GLD) und US-Staatsanleihen (IEF), jeweils nur im Aufwärtstrend.
- **Variante C** (beides kombiniert) schied schon in der Auswahl aus: 21,9 % Rückgang, erlaubt waren 20 %.

## 4. Ergebnisse

Basis: 1'000 USD, 0,35 USD + 0,02 % je Order, mit Dividenden, kein Zins auf Bargeld.

| Strategie | 2000–2015 | 2016–2026 | **2000–2026** | grösster Rückgang | Sharpe | Orders |
|---|---|---|---|---|---|---|
| QQQ halten | 1,6 % | 18,9 % | **8,2 %** | −83,0 % | 0,43 | 1 |
| V13 (nur SMA200) | 3,0 % | 15,5 % | **7,8 %** | −54,6 % | 0,53 | 176 |
| **V20-H1** | 4,4 % | 13,7 % | **8,0 %** | −33,9 % | 0,61 | 255 |
| V21 | 3,9 % | 13,9 % | **7,8 %** | −28,4 % | 0,62 | 300 |
| V22 | 4,8 % | 15,0 % | **8,8 %** | −25,4 % | 0,64 | 759 |
| Je 1/3 QQQ, Gold, Anleihen | 6,8 % | 10,9 % | **8,5 %** | −29,1 % | **0,84** | 73 |

Andere Kostenannahmen, 2000–2026, Rendite pro Jahr:

| Strategie | Basis | Stress (0,70 USD + 0,10 %, 1 Tag Verzug) | Basis + Geldmarktzins | 50-USD-Konto (1 % je Order) |
|---|---|---|---|---|
| QQQ halten | 8,2 % | 8,4 % | 8,2 % | 8,2 % |
| V20-H1 | 8,0 % | 7,5 % | 8,8 % | 2,3 % |
| V21 | 7,8 % | 8,1 % | 8,6 % | 4,6 % |
| V22 | 8,8 % | 7,5 % | 9,2 % | −1,8 % |
| Je 1/3 | 8,5 % | 8,5 % | 8,5 % | 8,4 % |

## 5. Urteil nach den Vorab-Regeln (2000–2015, gegen V20-H1)

| Kriterium | V21 | V22 |
|---|---|---|
| Höhere Rendite | ✗ 3,9 % gegen 4,4 % | ✓ 4,8 % gegen 4,4 % |
| Höhere Sharpe | ✗ 0,36 gegen 0,38 | ✓ 0,39 gegen 0,38 |
| Rückgang nicht grösser | ✓ 28 % gegen 34 % | ✓ 25 % gegen 34 % |
| Stresstest | ✓ positiv (4,3 %) | ✗ 2,9 % gegen 3,7 % |
| **Bestanden** | **nein** | **nein** |

V22 scheitert am Stresstest: Mit 471 statt 159 Orders in 2000–2015 fressen höhere Kosten und ein Tag Verzug den Vorsprung auf. Ohne Stress ist V22 in beiden Zeiträumen besser als V20-H1.

## 6. Robustheit (nur Information)

- **Nachbarwerte V22, 2000–2026:** SMA 150 bis 250, Volatilitätsziel 15 bis 25 %, Schwelle 5 bis 15 Punkte ergeben 7,8 bis 9,3 % pro Jahr. Es gibt also keinen einzelnen Glückswert. Der Rückgang schwankt aber zwischen 25 und 38 %.
- **Andere Märkte ab Juli 2002:** V22 schlägt V20-H1 auch bei SPY (8,8 gegen 7,9 %), IWM (6,6 gegen 4,9 %) und EFA (6,4 gegen 4,4 %). Halten bringt dort jeweils mehr Rendite (10,5 / 8,9 / 6,7 %), aber 55 bis 61 % Rückgang.
- **Bootstrap V22:** Median 9,0 % pro Jahr, 90-%-Bereich 4,0 bis 13,9 %. Wahrscheinlichkeit, besser zu sein als V20-H1: 79 %. Besser als Halten: 56 %. Das ist kein Nachweis.
- **Deflated Sharpe V22:** 0,96 bei 10 Versuchen, 0,05 bei 1,5 Mio. Versuchen. Die 1,5 Mio. betreffen nur Daten ab 2016.

## 7. Was das bedeutet

- 15–25 % pro Jahr sind mit diesen ETFs ohne Hebel nicht belegt. Realistisch sind langfristig etwa **8–9 % pro Jahr**, mit Rückgängen von 25–35 %.
- Der Nutzen der Trendregeln ist Schutz, nicht Mehrrendite: 34 statt 83 % Rückgang bei fast gleicher Rendite.
- Die simple Drittel-Aufteilung mit jährlichem Ausgleich hat die beste Sharpe und verträgt auch ein 50-USD-Konto. Sie war nur Vergleich und wurde nicht vorab als Kandidat festgelegt.

## 8. Paper Trading

- **V20-H1 läuft seit 23.12.2026** eingefroren im Chart-Room-Workflow neben k1-0, mit 10'000 USD Spielgeld.
- Aktuell hält der Bot Bargeld: QQQ schloss am 22.12. bei 669,19 und damit unter dem 200-Tage-Durchschnitt von 687,84.
- Der Bot führt nie rückwirkend aus. War er zu spät, gilt die nächste Eröffnung.
- Kontrolle: Zwei getrennte Programme (Python und Node) ergeben für 2017–2026 dieselbe Kontokurve, 85 Orders.
- Zwischenblick am 23.6.2027 (nur Fehlerkontrolle), Auswertung nach 36 Monaten.
- V21 und V22 laufen nach den Vorab-Regeln nicht als Paper-Bot.

## 9. Korrekturen am Protokoll V1–V20

- „Ein unberührter historischer Holdout existiert nicht“ stimmte nur für das mitgelieferte Archiv. Kurse vor 2016 waren frei verfügbar.
- „ICT/Box: alle Varianten negativ, auch vor Kosten“ stimmt je Variante über beide ETFs. ICT3 nur auf QQQ lag vor Kosten bei +1,6R (68 Trades), nach Kosten bei −7,6R.

## 10. Daten und Grenzen

- Yahoo-Tageskurse bis 21.12.2026. Ersatzreihen: Gold-Future vor November 2004 (ab August 2000), Anleihenfonds VFITX vor Juli 2002.
- Nicht enthalten: Steuern, Quellensteuer auf Dividenden, Währungsumrechnung CHF/USD.
- Ob du von der Schweiz aus US-ETFs bei IBKR kaufen darfst, ist weiterhin nicht geprüft.

## 11. Reproduktion

In `strategies/V21-V22/`, mit Internet, numpy und scipy:

```
python3 fetch.py            # Kurse laden
python3 test_v21.py         # kein Blick in die Zukunft, Gewichte ≤ 100 %
python3 v21.py dev          # Auswahl 2016–2026
python3 v21.py holdout      # Prüfung 2000–2015
python3 v22.py              # V22 und Robustheit
```

## 12. Nächste Schritte

1. Keine weitere Runde auf 2000–2026, beide Zeiträume sind jetzt verbraucht.
2. V20-H1 im Paper-Betrieb beobachten.
3. Mehr Rendite gibt es nur mit neuen Datenarten oder bewusst höherem Risiko, nicht mit mehr Tests auf denselben Kursen.
