# V21 – Vorregistrierung (23.12.2026, vor jeder Auswertung)

Ziel: besser als das eingefrorene V20-H1, ohne Overfitting. Es gibt keine Parametersuche. Alle Zahlen unten sind übliche runde Werte oder unverändert aus V20 übernommen.

## Daten
- Yahoo-Tageskurse. Erträge inklusive Ausschüttungen (bereinigte Kurse).
- QQQ (vor 10.3.1999: ^NDX, nur Anlauf), GLD (vor 18.11.2004: Gold-Future GC=F), IEF (vor 30.7.2002: Fonds VFITX), ^IRX als Geldmarktzins.
- Für Ersatzreihen gilt Eröffnung = Schluss, der Handel findet dort also erst zum Schluss des Folgetags statt.
- **Entwicklung: 2016 bis 22.12.2026.** Diese Jahre sind durch V12–V20 verbraucht.
- **Prüfzeitraum: 2000 bis 2015.** Diese Jahre kamen in V12–V20 nicht vor. Einschränkung: Dass Trendfilter 2000–2002 und 2008 geholfen haben, ist allgemein bekannt. Der Zeitraum ist für dieses Projekt unbenutzt, aber nicht vollkommen „blind“.

## Ausführung und Kosten
- Signal am Tagesschluss, Handel zur nächsten Eröffnung. Nur Long, kein Hebel, Summe der Gewichte ≤ 100 %.
- Basis: 1'000 USD, Bruchteile, 0,35 USD + 0,02 % je Order, **0 % Zins auf Bargeld**.
- Stress: 0,70 USD + 0,10 % je Order und 1 Tag Verzug.
- Zins: Basis plus Geldmarktzins auf Bargeld. Kleinkonto: 50 USD, 1 % je Order.

## Drei Hypothesen (mehr gibt es nicht)
- **A – Reserve arbeitet:** QQQ-Teil genau wie V20-H1. Was nicht in QQQ steckt, geht je zur Hälfte in GLD und IEF, jeweils nur über deren SMA200, sonst Bargeld. Begründung: Gold und Staatsanleihen laufen oft anders als Aktien, Bargeld bringt nichts.
- **B – Mehrere Trendlängen:** QQQ-Gewicht = Anteil erfüllter Trends (Schluss über SMA100, 150, 200, 250) × min(1; 20 % / Vola 20 Tage). Entscheidung nur am letzten Handelstag der Woche. Begründung: keine Abhängigkeit von einer einzigen Zahl wie 200, weniger Fehlsignale.
- **C = A + B:** QQQ-Teil wie B, Reserve wie A, beides wöchentlich.
- Umschichtung nur, wenn ein Gewicht um mehr als 10 Prozentpunkte abweicht oder ein Baustein neu dazukommt bzw. ganz wegfällt. Dann werden alle Gewichte gesetzt.

## Auswahl (nur Entwicklung 2016–2026, Basis)
Zulässig ist, wer max. Rückgang ≤ 20 %, Sharpe ≥ V20-H1, positive CAGR in 2016–2020 und 2021–2026 und positive CAGR im Stress hat. Gewählt wird die höchste CAGR. Ist keine Variante zulässig, gibt es kein V21.

## Prüfung (2000–2015, genau ein Lauf, erst nach dem Einfrieren der Wahl)
**Bestanden**, wenn der Gewinner im Prüfzeitraum gegen V20-H1 eine höhere CAGR **und** eine höhere Sharpe **und** keinen grösseren max. Rückgang hat und die CAGR im Stress positiv ist. Sonst durchgefallen. Kein Ausweichen auf eine andere Variante.

## Nur zur Information, ohne Einfluss auf die Wahl
Nachbarwerte (SMA, Vola-Ziel, Schwelle), Übertragung auf SPY, IWM und EFA, Block-Bootstrap, Deflated Sharpe.
