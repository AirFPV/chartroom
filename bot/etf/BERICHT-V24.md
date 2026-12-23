# Bericht V24: Nasdaq, Gold und Bitcoin kombiniert (Stand 23.12.2026)

## 1. Ergebnis

- **V24 erreicht im Rückblick 2000–2026 im Schnitt über 25 % pro Jahr, nach Broker-Kosten:** 25,8 % bei Interactive Brokers und 28,7 % bei Capital.com.
- **Nicht jedes Jahr:** Bei IBKR lagen 13 von 27 Jahren über 25 %, 3 waren im Minus.
- **Kein Beweis für die Zukunft:** Alle Jahre wurden zum Entwickeln benutzt. Vorsichtig gerechnet sind **12 bis 16 % pro Jahr** realistischer.

## 2. Die Idee

Eine einzelne Regel kam nie verlässlich auf 25 %. V24 kombiniert deshalb drei Bausteine, die kaum zusammenhängen (Korrelation zwischen 0,02 und 0,05). Fällt einer aus, tragen oft die anderen.

| Baustein | Regel | Trefferquote |
|---|---|---|
| **Nasdaq-Rücksetzer** | Nach schwachen Tagen kaufen, nur über dem 200-Tage-Durchschnitt. Mittel aus vier üblichen Definitionen. | 78 % |
| **Gold-Trend** | Je mehr der Durchschnitte 50/100/150/200 Tage unter dem Kurs liegen, desto grösser die Position. | 20 % |
| **Bitcoin-Trend** | Wie Gold. | 17 % |

- Über alle Handelsphasen sind 65 % im Plus. Trends haben wenige, dafür grosse Gewinner.
- **Grösse:** Schwankt ein Markt stark, wird die Position kleiner.
- **Zeitpunkt:** Entscheid nach US-Börsenschluss, Handel zur nächsten US-Eröffnung. Nur Long.

## 3. Umsetzung bei den Brokern

| | Interactive Brokers | Capital.com |
|---|---|---|
| Produkte | TQQQ (3× Nasdaq), UGL (2× Gold), IBIT (Bitcoin) | CFDs auf US100, Gold, Bitcoin |
| Kredit | keiner, Cash-Konto | Hebel über Margin |
| Kosten im Test | 0,35 USD + 0,02 % je Order | Spread, dazu Zins + 4 % pro Jahr über Nacht |
| Höchstes Engagement | 2,7× Konto | 5,6× Konto |
| Sinnvoll ab | rund 2'000 USD | rund 200 USD |

Offen bei IBKR:
- Gehebelte ETFs brauchen eine Zusatzfreigabe (Complex or Leveraged Products).
- Laut Schweizer Forum ist IBIT bei IBKR UK nicht ohne Weiteres kaufbar. Mögliche Alternative: ein Bitcoin-ETP an der Schweizer Börse (nicht getestet).

Offen bei Capital.com:
- Der Test nimmt an, dass Bitcoin mit Hebel 1:1 keine Übernacht-Kosten hat. Mit voller Finanzierung wären es 25,5 % statt 28,7 %.
- Welche Hebel für dein Konto gelten, sieht man erst im Konto selbst.

## 4. Zahlen

Start 10'000 USD, nach Kosten, vor Steuern.

| | 2000–2007 | 2008–2015 | 2016–2026 | **2000–2026** | grösster Rückgang | Sharpe |
|---|---|---|---|---|---|---|
| **V24 IBKR** | 17,5 % | 17,2 % | 38,9 % | **25,8 %** | −22 % | 1,23 |
| **V24 Capital.com** | 16,5 % | 17,6 % | 48,0 % | **28,7 %** | −36 % | 1,03 |
| V23 | – | – | – | 17,6 % | −39 % | 0,74 |
| V20-H1 | – | – | – | 8,0 % | −34 % | 0,61 |
| QQQ halten | – | – | – | 8,2 % | −83 % | 0,43 |

V24 IBKR je Jahr:

| 2000 | 2001 | 2002 | 2003 | 2004 | 2005 | 2006 | 2007 | 2008 |
|---|---|---|---|---|---|---|---|---|
| +8 % | +2 % | +30 % | +44 % | +5 % | +2 % | +23 % | +35 % | −15 % |

| 2009 | 2010 | 2011 | 2012 | 2013 | 2014 | 2015 | 2016 | 2017 |
|---|---|---|---|---|---|---|---|---|
| +37 % | +24 % | +25 % | +16 % | +17 % | +11 % | +35 % | +60 % | +123 % |

| 2018 | 2019 | 2020 | 2021 | 2022 | 2023 | 2024 | 2025 | 2026 |
|---|---|---|---|---|---|---|---|---|
| −4 % | +43 % | +94 % | +8 % | −8 % | +38 % | +69 % | +62 % | +2 % |

Schlechtester Monat: −14 % (IBKR), −24 % (Capital.com).

## 5. Härtetests

| Test (2000–2026) | IBKR | Capital.com |
|---|---|---|
| Basis | 25,8 % | 28,7 % |
| 1 Tag zu spät | 25,1 % | 27,9 % |
| dreifache Kosten bzw. dreifacher Spread | 24,5 % | 26,1 % |
| andere Trend- und Filterlängen, andere Vola-Fenster* | 24,0 bis 27,8 % | 25,8 bis 30,0 % |
| **ohne Bitcoin** | **16,2 %** | **15,3 %** |
| ohne Gold | 19,0 % | 22,7 % |
| ohne Nasdaq | 16,7 % | 17,5 % |

*Mit den ersten, etwas günstigeren Kostenannahmen gerechnet (Basis dort 26,3 % und 28,5 %).

**Risikostufe ohne Blick nach vorn:** Wird die Stufe nur aus 2000–2007 bestimmt, bringt sie 2008–2026 bei IBKR 33,9 % pro Jahr bei 27 % Rückgang. Bei Capital.com sind es 46,8 % bei 51 % Rückgang.

## 6. Die wichtigste Schwäche: rückblickende Auswahl

Nasdaq, Gold und Bitcoin gehören zu den grossen Gewinnern der letzten 25 Jahre. Das wusste 2000 niemand. Dieselben Regeln auf anderen Märkten (Sharpe):

| Regel | gewählter Markt | typischer anderer Markt |
|---|---|---|
| Trend | Gold 0,59 | 0,13 (18 Rohstoffe, Währungen und Fonds) |
| Rücksetzer | Nasdaq 0,60 | 0,17 (11 Aktienmärkte, US-Märkte meist 0,33 bis 0,58) |
| Trend | Bitcoin 1,44 | 0,62 (12 andere Coins) |

Die Richtung stimmt meist auch dort, der Vorteil ist aber deutlich kleiner. Daraus folgen diese Szenarien, gerechnet auf 2016–2026:

| Annahme für die Zukunft | IBKR | Capital.com |
|---|---|---|
| Vorteil bleibt wie 2016–2026 | 39 % | 48 % |
| Vorteil halbiert sich | **16 %** | **16 %** |
| nur so gut wie typische Vergleichsmärkte | **13 %** | **12 %** |
| kein Vorteil | −4 % | −9 % |

Die Chance auf mindestens 25 % pro Jahr über 10 Jahre liegt bei 54 % (IBKR) und 63 % (Capital.com), **falls** die Zukunft der Vergangenheit gleicht. Der grösste Rückgang in 10 Jahren wäre dann im Mittel 26 % (IBKR) oder 39 % (Capital.com), im schlechten Fall 39 % oder 57 %.

## 7. Paper Trading

- **V24 läuft seit 23.12.2026** in beiden Varianten eingefroren, je 10'000 USD Spielgeld. Verwendet werden echte Kurse von TQQQ, UGL und IBIT. Die Capital.com-Variante rechnet mit Nasdaq-100-Index, GLD und IBIT als Ersatz für die CFD-Kurse.
- **Aktuell keine Position.** Gold und Bitcoin liegen unter allen vier Durchschnitten, der Nasdaq unter seinem 200-Tage-Durchschnitt.
- Kontrolle: Backtest (Python) und Bot (Node) ergeben auf Testkursen dieselbe Kontokurve.
- Zwischenblick am 23.6.2027 (nur Fehlerkontrolle), Auswertung nach 24 Monaten.
- **Abbruchregel:** V24 gilt als gescheitert, wenn das Konto mehr als 40 % (IBKR) oder 57 % (Capital.com) unter den Höchststand fällt.

## 8. Grenzen

- Rund 60 Auswertungen von Bausteinen, Kombinationen und Risikostufen führten zu V24. Einen unbenutzten Prüfzeitraum gibt es nicht mehr.
- Bitcoin trägt den grössten Teil der letzten zehn Jahre. Vor September 2014 fehlt er im Test.
- Nicht enthalten: Steuern, Wechselkurs CHF/USD, Ausfälle von Broker oder Produkt, Kurslücken bei CFDs.
- CFDs sind riskant, die Mehrheit der Privatanleger verliert damit Geld. Das ist keine Anlageberatung.

## 9. Reproduktion

In `strategies/V24/`, mit Internet, numpy und numba. Kurse werden beim ersten Lauf geladen:

```
export DATA23=data24
python3 -c "import v24lib, v23; v23.SYMS = v24lib.SYMS; v23.fetch()"
python3 v24x.py && python3 v24y.py && python3 v24z.py   # Erkundung
python3 v24w.py                                          # Gegentests auf fremden Märkten
python3 v24f.py                                          # Endabrechnung
```

Der eingefrorene Bot liegt in `paper_trading/v24/` (Regeln, Einstellungen, Prüfsummen).

## 10. Quellen zu den Brokern

- Capital.com Gebühren: https://capital.com/en-ae/ways-to-trade/fees-and-charges
- Capital.com US100: https://capital.com/en-eu/markets/indices/us-tech-100-vip-index
- Capital.com Gold: https://capital.com/en-eu/markets/commodities/gold-spot-commodity-3
- Capital.com Bitcoin: https://capital.com/lp-btc-trading-mena
- Capital.com API mit Demokonto: https://open-api.capital.com/
- IBKR Freigabe für Hebelprodukte: https://interactivebrokers.ie/en/accounts/trading-and-market-data.php
- IBIT bei IBKR UK (Forum): https://forum.mustachianpost.com/t/buying-ibit-as-a-swiss-citizen/17020
