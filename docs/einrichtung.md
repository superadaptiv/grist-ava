# Anleitung: AVA-System in Grist einrichten (ab leerem Dokument)

Dauer: etwa 10 Minuten. Du brauchst:
- dein self-hosted Grist,
- die **Widget-URL**, z. B. `https://<dein-name>.github.io/grist-ava/widgets/lv-editor/`. Wie du sie bekommst, steht im README unter Abschnitt 1 und 2.
- Chrome, Edge oder Firefox. Für den Druck mit Seitenzahlen „x/y“ ist Chrome oder Edge am besten.

> Kurzfassung: leeres Dokument anlegen → Widget auf „Benutzerdefiniert“ umstellen und URL eintragen → „Einrichten“ klicken. Die Tabellen legt das Widget selbst an.

---

## Schritt 1: Leeres Dokument anlegen
1. Auf der Grist-Startseite **Neu hinzufügen → Leeres Dokument** wählen.
2. Das Dokument oben links umbenennen, z. B. **„AVA“**.

Grist legt automatisch eine Seite **Table1** mit einer leeren Tabelle an. Die brauchen wir gleich als „Träger“ für das Widget.

## Schritt 2: Hilfstabelle umbenennen
Ein Custom Widget in Grist hängt immer an irgendeiner Tabelle. Der LV-Editor liest seine Daten selbst und braucht diese Tabelle nicht, sie bleibt einfach leer.

1. Links unten unter **Rohdaten** die Tabelle **Table1** suchen.
2. Auf den Namen klicken und in **`LV_Ansicht`** umbenennen.

Optional: In der Tabelle die Spalten A, B, C löschen. Nötig ist das nicht.

## Schritt 3: Seite in den LV-Editor verwandeln
1. Links die Seite **Table1** öffnen (sie heißt jetzt vielleicht schon „LV_Ansicht“).
2. Oben rechts am Widget auf **⋮ → Widget ändern** klicken.
3. Als Widget **Benutzerdefiniert** (Custom) wählen, Daten: **LV_Ansicht**, dann **Speichern**.
4. In der rechten Leiste unter **WIDGET** die Option **Benutzerdefinierte URL** (Custom URL) wählen und die Widget-URL einfügen.
5. Unter **ZUGRIFFSEBENE** den Wert **Vollständiger Dokumentenzugriff** einstellen und bestätigen.
   Ohne diesen Zugriff kann das Widget keine Tabellen lesen oder anlegen.
6. Die Seite links per Doppelklick in **„LV-Editor“** umbenennen.
7. Tipp: Den Widget-Titel ausblenden oder kurz halten und die Seite über das Seitenmenü auf volle Breite ziehen.

## Schritt 4: Tabellen anlegen lassen
Das Widget meldet sich mit einem gelben Hinweis **„Ersteinrichtung“**.

1. Auf **Einrichten** klicken und die Rückfrage bestätigen.
2. Das Widget legt jetzt an:
   - **Projekte**
   - **Leistungsverzeichnisse** (verknüpft mit Projekte)
   - **Titel** (verknüpft mit LV, mit Untertiteln über „Übergeordnet“)
   - **Positionen** (verknüpft mit Titel, mit Formeln für Gesamtpreis und LV)

   Dazu kommen die passenden Auswahllisten (Einheit, Positionsart, Bearbeitungsstand, Gewerk) und Euro-Formate.
3. Kontrolle: Unter **Rohdaten** stehen jetzt diese vier Tabellen. Neue Seiten erscheinen dafür nicht, die legst du bei Bedarf in Schritt 7 an.

Wie alle Grist-Aktionen lässt sich das mit **Strg/Cmd+Z** rückgängig machen.

## Schritt 5: Erstes Projekt und LV anlegen
Direkt nach dem Einrichten öffnet sich der Dialog **„Neues Leistungsverzeichnis“**.
1. Projektnummer, Projektname, Bauherr und Adresse eintragen.
2. LV-Nummer (z. B. `02`), Gewerk und LV-Bezeichnung (z. B. „Rohbauarbeiten“) eintragen und auf **Anlegen** klicken.
3. Danach fragt das Widget nach dem ersten **Titel**, z. B. „Baustelleneinrichtung“.

Weitere LVs oder Projekte legst du jederzeit über **+ LV** oben neben der LV-Auswahl an.

## Schritt 6: Büro-Angaben für den Druck
Oben rechts auf **⚙ Einstellungen** klicken:
- **Büro / Planer**, **Anschrift**, **Ansprechpartner, Telefon, E-Mail**: erscheinen im Planer-Block auf dem Deckblatt
- **MwSt.-Satz** (Standard 19 %)
- **Schrittweite Positionen** (Standard 10, also 0010, 0020 …)

Die Angaben werden in den Optionen des Widgets gespeichert und gelten für dieses Dokument.

## Schritt 7: Arbeiten mit dem LV-Editor
| Aufgabe | So geht's |
|---|---|
| Titel anlegen | **+ Titel** unten links |
| Untertitel (01.01) | Titel markieren → **+ Untertitel** |
| Position oder Titel verschieben | mit der Maus ziehen (Position auch auf eine andere Titelzeile) |
| Titel umbenennen oder löschen | ✎ beim Überfahren oder Doppelklick auf den Titel |
| Vor- und Nachbemerkungen (LV und Titel) schreiben, ein-/ausschalten | Reiter **T „Texte“** in der linken Leiste |
| Position aktiv/inaktiv | grüner bzw. grauer Punkt vor der OZ anklicken |
| Reihenfolge | ▲▼ beim Überfahren (Titel), ↑↓ in der Tabelle (Positionen) |
| Position anlegen | Untertitel markieren → **+ Position** (oder Strg/Cmd+Enter). Sie wird hinter der markierten eingefügt. |
| Bearbeiten | Position anklicken → rechts im Inspector. Gespeichert wird automatisch. |
| Eventual- und Bedarfspositionen | im Inspector unter **Positionsart**. Sie erscheinen mit „Nur Einh.-Pr.“ ohne Summe. |
| Ansicht als Dokument | oben **Dokument** |
| Drucken / PDF | **Drucken ▾ → Ausschreibung** (ohne Preise, Bieterfelder) oder **Kostenvoranschlag**. Im Druckfenster „Als PDF speichern“ wählen. |
| OZ einfrieren | Bearbeitungsstand des LV auf **Ausschreibung** setzen (in der Tabelle Leistungsverzeichnisse) |

Deckblatt-Felder (Vergabeverfahren, Angebotsfrist, Submission, Zuschlagsfrist, Ort der Angebotsabgabe) und den LV-Status pflegst du in der Tabelle **Leistungsverzeichnisse**. Dafür ist der nächste Schritt praktisch.

## Schritt 8 (empfohlen): Seite „Projekte & LVs“ in Grist
1. **Neu hinzufügen → Neue Seite hinzufügen → Tabelle**, Daten: **Projekte**, dann **Seite hinzufügen**.
2. Auf dieser Seite **Neu hinzufügen → Widget zur Seite hinzufügen → Tabelle**, Daten: **Leistungsverzeichnisse**, **Auswählen per: PROJEKTE**.
3. Optional noch ein Widget **Karte** mit Daten **Leistungsverzeichnisse** und **Auswählen per: LEISTUNGSVERZEICHNISSE**, um die Deckblatt-Felder bequem auszufüllen.

So siehst du links die Projekte und rechts die LVs des gewählten Projekts.

## Schritt 9 (neu in 2.8): Zeiterfassung einrichten
1. Im Widget links auf das **Uhr-Symbol** klicken.
2. Oben erscheint „Zeiterfassung einrichten“ → **Jetzt einrichten**. Das Widget legt die Tabellen **Zeiteintraege** und **Tags** an, dazu drei Beispiel-Tags (Entwurf, Ausschreibung, Bauüberwachung).
3. Rechts oben über das Regler-Symbol: **deinen Namen** eintragen (wird nur auf diesem Gerät gespeichert) und die **Soll-Stunden pro Woche** (Standard 40).
4. Deine eigene Tag-Liste kannst du später in Grist direkt in die Tabelle **Tags** kopieren (Spalten *Name*, *Farbe* als #RRGGBB, *Beschreibung*, *Aktiv*). Das Widget liest sie automatisch.

So wird gearbeitet:
- **Liste:** oben Projekt, LP, Tags, Notiz, Datum und Zeit eintragen, **Enter** speichert. Zeit als `13–14:30` oder als Dauer `1,5h`. Projekt, LP und Tags bleiben für den nächsten Eintrag stehen. Klick auf eine Zeile öffnet sie zum Bearbeiten oder Löschen.
- **Kalender:** Zeit mit der Maus aufziehen = neuer Eintrag. Block ziehen = verschieben (auch auf einen anderen Tag), Unterkante ziehen = Dauer ändern. Klick = bearbeiten.
- **Timer:** „▶ Timer mit diesen Angaben starten“ unter der Eingabezeile. Oben rechts läuft die Uhr, ■ stoppt und trägt die Zeit ein.
- **Auswertung:** Woche, Monat, Quartal, Jahr oder frei; Filter nach Projekt, Person und Tätigkeit. Daraus **Stundenliste PDF** (mit Logo unten rechts) und **Export Excel**.

## Schritt 10 (neu in 2.9): Mengen und Variablen
1. Im Widget links auf das **Lineal-Symbol** (Mengen & Variablen) klicken.
2. Oben erscheint „Mengen & Variablen einrichten“ → **Jetzt einrichten**. Das Widget legt die Tabelle **Variablen** an und in **Positionen** die Spalten **Mengenformel** und **Mengenansatz**.
3. Mit **+ Variable** Werte für das Projekt anlegen, z. B. `Breite` = `4,30`, `Tiefe` = `3,68`, `Grundfläche` = `Breite × Tiefe`. Variablen gelten für alle LVs des Projekts.

So wird gearbeitet:
- **Formel im Mengenfeld:** In einer Position ins Feld *Menge* ein `=` tippen, dann rechnen: `=4,20 + 3,85 + 2 × 2,40` oder `=Grundfläche`. Erlaubt sind + − × / ( ) und Kommazahlen; `x` oder `*` gehen auch als Malzeichen. Beim Tippen schlägt das Widget passende Variablen vor (↑↓ und Enter). Die Menge wird ausgerechnet und als Zahl gespeichert.
- **Mengenansatz (Rechenzeilen):** Unter der Menge auf **≡ Mengenansatz** klicken. Jede Zeile hat eine Bezeichnung und einen Ansatz, die Summe wird die Menge. Abzüge mit Minus (`−2 × 0,885 × 2,01`). Beginnt ein Ansatz mit `×` oder `/`, rechnet er mit der Zeile darüber weiter (z. B. Wandlänge, darunter `× Raumhöhe`). **Enter** legt eine neue Zeile an.
- **Lösen:** macht aus der berechneten Menge wieder eine feste Zahl.
- **→ Variable:** speichert die Formel einer Position als neue Variable und verwendet sie dort.
- **Nachrechnen:** Ändert sich eine Variable, werden alle Mengen des Projekts sofort angepasst. Ausnahme: LVs mit Status *Ausschreibung* oder *Beauftragt* werden nicht automatisch geändert. Dort zeigt die Position einen Hinweis, und man übernimmt das neue Ergebnis bewusst.
- **Umbenennen:** Wird eine Variable umbenannt, passt das Widget alle Formeln mit an.
- In der Liste steht vor jeder berechneten Menge ein kleines **ƒ** (orange = Menge weicht vom Ergebnis ab, rot = Fehler in der Formel).
- **Drucken ▾ → Mengenermittlung** druckt alle Formeln und Rechenzeilen des LV mit den verwendeten Variablen, als Anlage zum LV.
- Wer in Grist direkt eine Zahl in *Menge* einträgt, bekommt im Widget den Hinweis „weicht ab“, mit der Wahl *Ergebnis übernehmen* oder *Formel lösen*.

## Schritt 11 (neu in 3.0): Aufgaben
1. Im Widget links auf das **Häkchen-Symbol** (Aufgaben) klicken.
2. Oben erscheint „Aufgaben einrichten“ → **Jetzt einrichten**. Das Widget legt die Tabelle **Aufgaben** an und in **Zeiteintraege** die Spalte **Aufgabe**. Ist die Zeiterfassung noch nicht eingerichtet, wird sie gleich mit angelegt.

So wird gearbeitet:
- **Schnelleingabe:** oben einfach tippen und **Enter**. Kürzel im Text werden erkannt: `#2501` (Projekt), `@Markus` (zuständig), `heute`, `morgen`, `Fr`, `12.12.`, `nächste Woche`, `16:00` (Uhrzeit) und `!` (wichtig). Unter dem Feld steht, was erkannt wurde.
- **Liste:** gruppiert nach Überfällig, Heute, Diese Woche, Später und Ohne Datum. Kreis anklicken = erledigt. Ein roter Kreis heißt „wichtig“. Erledigte Aufgaben sind unten eingeklappt.
- **Board:** Spalten Offen, In Arbeit, Warten auf andere, Erledigt. Karten mit der Maus zwischen den Spalten verschieben.
- **Details rechts:** Klick auf eine Aufgabe. Dort Projekt, LV, Status, Fälligkeit, Zuständig, Wiederholung, Leistungsphase, Tätigkeit, Schätzung, Teilschritte und Notiz. Änderungen werden sofort gespeichert.
- **Wiederholen:** täglich, wöchentlich oder monatlich. Beim Erledigen entsteht automatisch die nächste Aufgabe.
- **Zeit an der Aufgabe:** ▶ an der Aufgabe startet den Timer. Projekt, Leistungsphase, Tätigkeit und Titel werden in die Zeiterfassung übernommen. In den Details stehen die gebuchten Stunden, ein Balken gegen die Schätzung und die einzelnen Einträge. **+ Zeit nachtragen** öffnet einen Eintrag, der schon mit der Aufgabe verknüpft ist.
- **Aufgaben in der Zeiterfassung:** Im Feld „Was wurde gemacht?“ erscheinen beim Tippen die offenen Aufgaben des Projekts (↑↓ und Enter). Mit dem Häkchen **Aufgabe damit erledigt** wird die Aufgabe beim Eintragen gleich abgeschlossen. Verknüpfte Einträge haben in der Liste ein ☑.
- **Erledigt, aber ohne Zeit:** Über der Wochenliste stehen Aufgaben, die diese Woche erledigt wurden, aber keine Zeit haben. Ein Klick übernimmt sie in die Eingabezeile.
- **Meine:** Ist in der Zeiterfassung dein Name eingetragen, zeigt der Schalter „Meine“ nur Aufgaben, die dir oder niemandem zugewiesen sind.

## Schritt 11a (neu in 4.0): Notizen, Einträge und Bauzeitenplan
Ein Eintrag in der Tabelle **Aufgaben** ist jetzt mehr als eine Aufgabe. Er beginnt als Notiz und bekommt bei Bedarf Eigenschaften dazu:
- **Notiz:** jeder Eintrag (Titel und Text).
- **Aufgabe:** sobald ein **Status** gesetzt ist. Nur diese Einträge stehen unter „Aufgaben“.
- **Bauzeitenplan:** sobald ein **Beginn** gesetzt ist. **Ende** leer = Meilenstein.
- **Zeit:** Zeiteinträge bleiben eigene Zeilen und zeigen über **Zeiteintraege.Aufgabe** auf den Eintrag.

Einrichten: Notizen, Aufgaben oder Bauzeitenplan öffnen → Banner **Jetzt einrichten**. Das Widget legt in **Aufgaben** fünf Spalten an: Beginn, Ende, Gruppe, Folgt_auf, Fortschritt. Bestehende Aufgaben und Zeiten bleiben unverändert.

- **Notizen** (Dokument-Symbol): alle Einträge eines Projekts, nach Heute, Diese Woche, Früher. Abzeichen zeigen, was ein Eintrag schon ist. Rechts unter **Daraus machen**: Aufgabe, Timer starten (oder Zeit nachtragen), Im Bauzeitenplan.
- **Eintrag rechts:** Jeder Abschnitt (Aufgabe, Bauzeitenplan) hat **entfernen**. Dann verschwindet nur diese Eigenschaft, der Eintrag bleibt.
- **Bauzeitenplan** (Balken-Symbol): Woche, Monat, Quartal. Balken ziehen verschiebt, Ränder ziehen ändert die Dauer (mit Maus). **Folgt auf** verknüpft Vorgänger. Nachfolger rücken automatisch nach hinten, wenn ein Vorgänger länger dauert. Schalter **Fällige Aufgaben** zeigt Aufgaben ohne Zeitraum als kurze Balken. Farben kommen vom Gewerk (ab 4.2), sonst vom LV.
- **Zeiterfassung:** Im Feld „Was wurde gemacht?“ werden alle Einträge vorgeschlagen. Aus einer neuen Beschreibung wird mit „+ Neuer Eintrag“ direkt eine Notiz.

## Schritt 11b (neu in 4.2): Navigation nach Themen und Gewerke-Liste
**Navigation:** Die Leiste links hat nur noch drei Themen: **Projekte**, **Büro** (Notizen, Aufgaben, Zeiterfassung) und **Dokumente** (LV, Bauzeitenplan). Die Ansichten eines Themas stehen oben als Reiter. Im LV kommen rechts daneben Liste, Mengen, Texte, Dokument und Drucken. Jedes Thema merkt sich den zuletzt offenen Reiter. Auf Handy und Tablet zeigt das Menü oben dieselben Themen, darunter die Reiter.

**Gewerke:** Eine Liste für LV und Bauzeitenplan, damit ein Gewerk überall gleich heißt und gleich aussieht.
- Einrichten: **Einstellungen → Gewerke bearbeiten … → Jetzt einrichten**. Das Widget legt die Tabelle **Gewerke** mit einer Startliste an (19 Gewerke mit Farbe, Kostengruppe DIN 276 und VOB/C), stellt **Leistungsverzeichnisse.Gewerk** auf eine Referenz um und legt **Aufgaben.Gewerk** an. Bisherige Gewerke der LVs bleiben erhalten; Namen, die nicht in der Startliste stehen, kommen dazu. Vorher am besten eine Sicherung anlegen.
- Erweitern: in **Gewerke bearbeiten …** mit **+ Gewerk**, oder direkt in jeder Gewerk-Auswahl (LV-Angaben, neues LV, Balken im Bauzeitenplan) über **+ Neues Gewerk …**.
- Umbenennen wirkt überall. Ein benutztes Gewerk lässt sich nicht löschen, nur **ausblenden** (erscheint dann nicht mehr in den Auswahllisten).
- Die **Farbe** gilt für die Balken im Bauzeitenplan: zuerst das Gewerk des Balkens, sonst das Gewerk des verknüpften LV.

## Neu in 4.3: Aktuelles Projekt, rechte Spalte, Meilensteine
Keine Änderung an den Tabellen nötig.
- **Aktuelles Projekt oben rechts:** Eine Auswahl in der Reiterzeile gilt für Büro und Dokumente (Notizen, Aufgaben, Zeiterfassung, LV, Mengen, Bauzeitenplan). Im Büro gibt es zusätzlich **Alle Projekte**. Dokumente arbeiten immer in einem Projekt; bei „Alle Projekte“ nehmen sie das zuletzt gewählte. Ein Klick auf ein Projekt in der Projektübersicht setzt es ebenfalls. Die Auswahl bleibt nach dem Neuladen erhalten. Auf Handy und Tablet sitzt sie vorne in der zweiten Menüzeile. In der Zeiterfassung zeigt die Wochenliste weiter alle Buchungen, neue Buchungen starten im aktuellen Projekt.
- **Rechte Spalte:** Das Detail von Notizen, Aufgaben und Bauzeitenplan ist so breit wie der Inspector in Projekten und LV und reicht bis ganz oben.
- **Projektübersicht:** ohne Kennzahl-Kacheln, Statusfilter in der Kopfzeile wie bei den anderen Ansichten.
- **Ausgewählte Zeile:** Akzentstrich links und feiner Rahmen statt Flächenfarbe.
- **Bauzeitenplan:** Knopf **◆ Meilenstein** neben **+ Balken**. Rechts unter **Art** lässt sich ein Eintrag zwischen Balken und Meilenstein umschalten. Neben **Vorgänger** gibt es jetzt **Nachfolger** mit „+ Nachfolger …“; ein neuer Nachfolger rückt bei Bedarf hinter den Eintrag.

## Schritt 11c (neu in 4.4): Kalenderabo für die Zeiterfassung
Termine, die du unterwegs im Kalender auf dem Handy einträgst, erscheinen in der Zeiterfassung als Vorschläge. Ein Klick auf **Übernehmen** öffnet den Eintrag mit Datum, Uhrzeit, Titel und (wenn erkennbar) Projekt; **Speichern** bucht ihn.

**Warum Grist den Kalender holt und nicht der Browser:** iCloud, Google und Outlook erlauben keinen Abruf ihrer Kalender-Links aus fremden Webseiten (CORS). Das Widget im Browser kann den Link also nicht laden. Grist kann es über die Formel-Funktion `REQUEST`, die auf dem Server läuft. Die ist aus Sicherheitsgründen ab Werk aus.

**A. Einmalig auf dem NAS: REQUEST in Grist einschalten**
1. UGOS → **Docker** → **Container** → `grist` → **Bearbeiten** (bzw. im Projekt die `docker-compose.yml`).
2. Bei den **Umgebungsvariablen** hinzufügen: `GRIST_ENABLE_REQUEST_FUNCTION` = `true`
   In einer compose-Datei:
   ```yaml
   environment:
     - GRIST_ENABLE_REQUEST_FUNCTION=true
   ```
3. Container **neu starten**. Die Daten bleiben dabei erhalten (sie liegen im Ordner `persist`).
4. Das NAS braucht Internet, damit Grist den Kalender erreicht.

Hinweis: Mit dieser Einstellung darf jede Formel in jedem Dokument dieses Grist-Servers Webadressen abrufen. Für ein Grist, das nur im eigenen Netz läuft und nur von dir benutzt wird, ist das unkritisch. Grist von außen erreichbar machen solltest du damit nicht ohne Weiteres.

**B. Kalender-Link holen** (am besten ein eigener Kalender, z. B. „Büro“, damit private Termine draußen bleiben)
- **iCloud (iPhone):** Kalender-App → **Kalender** → ⓘ neben dem Kalender → **Öffentlicher Kalender** einschalten → **Link teilen** → kopieren. Am Mac: Kalender-App → Rechtsklick auf den Kalender → **Teilen** → **Öffentlicher Kalender**.
- **Google:** calendar.google.com → Einstellungen → Kalender wählen → **Privatadresse im iCal-Format**.
- **Outlook / Microsoft 365:** Einstellungen → Kalender → Freigegebene Kalender → **Kalender veröffentlichen** → ICS-Link.

Der Link ist geheim: Wer ihn kennt, kann den Kalender lesen. Er liegt danach in deinem Grist-Dokument (und in den Sicherungen).

**C. In der App eintragen**
1. Zeiterfassung → oben rechts **⚙** (Einstellungen) → Abschnitt **Kalenderabo** → Link einfügen → **Speichern**.
2. Beim ersten Mal fragt die App, ob sie die Tabelle **Kalender** und die Spalte **Zeiteintraege.Kalender_ID** anlegen darf → bestätigen.
3. Nach ein paar Sekunden steht in der Liste der Block **„Aus dem Kalender“**. Im Tages- und Wochenkalender erscheinen die Termine gestrichelt.

**So funktioniert es im Alltag**
- Gezeigt werden Termine der angezeigten Woche, die schon begonnen haben und noch nicht gebucht sind. Gebuchte verschwinden, **✕** blendet einen Termin aus (z. B. privat).
- Das Projekt wird erkannt, wenn Projektnummer, Projektname oder Straße im Titel, Ort oder in der Beschreibung des Termins stehen, z. B. „2501-MUS Baustelle“.
- Die App holt den Kalender beim Öffnen der Zeiterfassung höchstens alle 15 Minuten neu, **↻ abrufen** holt sofort. iCloud und Google geben neue Termine selbst oft erst nach einigen Minuten im Link heraus.
- Wiederholte Termine (täglich, wöchentlich, monatlich, jährlich) und Ausnahmen werden aufgelöst. Mehrtägige Termine (Urlaub, Messe) werden nicht vorgeschlagen.
- Mehrere Personen: Wer in den Einstellungen einen Namen eingetragen hat, bekommt eine eigene Zeile in der Tabelle Kalender und sieht nur den eigenen Kalender.

**Wenn es nicht klappt**
| Meldung im Block | Lösung |
|---|---|
| „Grist darf noch keine Links abrufen …“ | Schritt A fehlt oder der Container wurde nicht neu gestartet. |
| „… nicht erreichbar (Internet/DNS …)“ | Das NAS kommt nicht ins Internet oder der Link ist falsch geschrieben. |
| „… antwortet mit 404/403“ | Der Kalender ist nicht mehr öffentlich bzw. der Link wurde neu erzeugt. Neuen Link eintragen. |
| bleibt bei „wird abgerufen …“ | In Grist unter **Rohdaten → Kalender** die Spalte **Termine** ansehen; dort steht ggf. ein Fehler. |

## Schritt 11d (neu in 4.5): Vergabe mit Preisspiegel
Unter **Dokumente** gibt es den Reiter **Vergabe** direkt hinter LV. Oben wählst du das LV (LVs im Stand „Ausschreibung“ stehen zuerst), darunter drei Ansichten: **Angebote · Preisspiegel · Wertung**.

1. Beim ersten Öffnen erscheint **Vergabe einrichten** → **Jetzt einrichten**. Angelegt werden die Tabellen **Firmen**, **Angebote** und **Angebotspreise** sowie die Spalten **Leistungsverzeichnisse.Wertungsregeln** und **.Nebenangebote_zugelassen**. Bestehende Daten werden nicht verändert.
2. **Firmen:** Einstellungen (Zahnrad) → **Firmen bearbeiten …**, oder direkt beim Hinzufügen eines Bieters. Firmen mit dem Gewerk des LV stehen in der Bieterauswahl oben.
3. **Bieter:** Vergabe → Angebote → **+ Bieter**. Jeder Bieter bekommt einen Buchstaben (A, B, C …) und den Status „angefragt“.
4. **Preise erfassen**, drei Wege:
   - **Bieter-Excel dieser App:** Den Rücklauf der Datei „…_Bieter.xlsx“ mit **Angebot einlesen** wählen. Ab 4.5 enthält diese Datei ein verstecktes Blatt „_lv“ mit LV-Kennung, Stand und Positions-IDs, und nur die EP-Spalte ist zum Ausfüllen frei (Blattschutz ohne Kennwort). Ältere Bieter-Dateien gehen auch, dann über die OZ.
   - **Fremde Excel / CSV:** Spalten einmal zuordnen (OZ, EP, ggf. GB, Kurztext, Menge, Einheit). Die Zuordnung wird je Firma gemerkt. Alte .xls-Dateien vorher als .xlsx speichern.
   - **Von Hand** (Papierangebot): im Preisspiegel oben **Preise von Hand …** und den Bieter wählen, dann EP eintippen. Tab oder Enter springt zur nächsten Position. „enthalten“ und „0“ sind gültige Angaben, leer heißt „Preis fehlt“.
5. Beim Einlesen prüft die App: LV-Kennung, fehlende oder neue Positionen, geänderte Texte/Mengen/Einheiten, Rechenfehler (gewertet wird mit dem EP), fehlende Preise, Summe gegen das Angebotsschreiben und auffällige Preise. Erneutes Einlesen ersetzt die Preise, der alte Stand bleibt im Verlauf am Angebot.
6. **Preisspiegel:** Bieter in Reihenfolge der Wertung, niedrigster Preis grün, höchster rot, auffällig (unter 60 % oder über 140 % vom Mittel der anderen) orange umrandet, fehlende Preise schraffiert, Σ = Rechenfehler. Eine Zeile anklicken zeigt rechts alle Preise, die Erklärung und „Was wäre wenn“ (Menge ±30 %).
7. **Wertung:** Summe nach Prüfung, Nachlass, Skonto (nur wenn eingeschaltet), Wertungssumme netto/brutto, Abweichung zum Kostenansatz, Eventualpositionen einzeln. Rechts die Rangfolge und die **Wertungsregeln** (je LV, „ändern“).
8. Nach der Submission eingegangene Angebote (Eingang nach dem Termin im Feld **Submission** der LV-Angaben) bleiben sichtbar, werden aber nicht gewertet. Ausgeschlossene ebenso.

Noch nicht enthalten (folgt): GAEB-Import, Nebenangebote, Zuschlag mit Auftrag und Auftrags-LV, Briefe (Absagen, Auftragsschreiben).

## Schritt 12: Kurz prüfen
- In **Rohdaten → Positionen** sollte die Spalte **Titel** den Titelnamen zeigen und keine Zahl.
  Falls doch eine Zahl erscheint: Spalte anklicken → rechts **Spalte anzeigen** → *Titelbezeichnung* wählen.
  Dasselbe gilt für `Leistungsverzeichnisse.Projekt` (→ Projektname), `Titel.Leistungsverzeichnis` (→ LV_Bezeichnung), `Titel.Uebergeordnet` (→ Titelbezeichnung) und `Positionen.LV` (→ LV_Bezeichnung).
- Eigene Einheiten (z. B. „m²“ statt „m2“): Spalte **Positionen.Einheit** → rechts **Auswahlmöglichkeiten** bearbeiten. Das Widget übernimmt die Liste.

---

## Anhang A: Datenmodell zum Nachbauen oder Prüfen

Wer die Tabellen von Hand anlegen will, muss die Spalten-IDs **genau so** schreiben. Die IDs sind entscheidend, die Beschriftungen nicht.

**Projekte**
| Spalten-ID | Typ |
|---|---|
| Projektnummer | Text |
| Projektname | Text |
| Bauherr | Text |
| Strasse | Text |
| PLZ | Text |
| Ort | Text |
| Architekt | Text |
| Projektstatus | Auswahl: Planung, Ausschreibung, Ausführung, Abgeschlossen |

**Leistungsverzeichnisse**
| Spalten-ID | Typ |
|---|---|
| LV_Nummer | Text |
| LV_Bezeichnung | Text |
| Projekt | Referenz → Projekte (anzeigen: Projektname) |
| Gewerk | Auswahl; ab 4.2 nach „Gewerke einrichten“: Referenz → Gewerke (Spalte anzeigen: Name) |
| Bearbeitungsstand | Auswahl: Entwurf, Prüfung, Ausschreibung, Beauftragt |
| Ausgabe_Datum | Datum |
| Abgabedatum | Datum |
| Vorbemerkung | Text |
| Nachbemerkung | Text |
| Vorbemerkung_ausblenden | Toggle (Bool) |
| Nachbemerkung_ausblenden | Toggle (Bool) |
| Vergabeverfahren | Text |
| Angebotsfrist | Text |
| Submission | Text |
| Zuschlagsfrist | Text |
| Ort_Angebotsabgabe | Text |

**Titel**
| Spalten-ID | Typ |
|---|---|
| Titelnummer | Text (nur die eigene Stufe, z. B. „02“) |
| Titelbezeichnung | Text |
| Leistungsverzeichnis | Referenz → Leistungsverzeichnisse |
| Uebergeordnet | Referenz → Titel (leer = Haupttitel) |
| Sortierung | Numerisch |
| Vorbemerkung | Text |
| Nachbemerkung | Text |
| Vorbemerkung_ausblenden | Toggle (Bool) |
| Nachbemerkung_ausblenden | Toggle (Bool) |

**Positionen**
| Spalten-ID | Typ |
|---|---|
| Titel | Referenz → Titel |
| Positionsnummer | Text (volle OZ, z. B. „01.02.0010“) |
| Sortierung | Numerisch |
| Kurztext | Text |
| Langtext | Text (Zeilenumbruch an) |
| Menge | Numerisch (3 Nachkommastellen) |
| Einheit | Auswahl: m, m2, m3, Stk., psch, lfm, kg, t, h, Wo |
| Einheitspreis | Numerisch, Währung EUR |
| Gesamtpreis | **Formel:** `ROUND($Menge * $Einheitspreis, 2)` |
| Positionstyp | Auswahl: Normal, Bedarfsposition, Eventualposition, Alternativposition |
| Aktiv | Umschalter (Bool) |
| LV | **Formel:** `$Titel.Leistungsverzeichnis` (Typ Referenz → Leistungsverzeichnisse) |
| Mengenformel | Text (ab 2.9, z. B. `Grundfläche × 2`, ohne „=“) |
| Mengenansatz | Text (ab 2.9, Rechenzeilen als JSON, vom Widget gepflegt) |

**Variablen** (Mengen, ab 2.9)
| Spalten-ID | Typ |
|---|---|
| Projekt | Referenz → Projekte (Spalte anzeigen: Projektname) |
| Name | Text (Buchstaben, Ziffern, _) |
| Formel | Text (Zahl oder Formel, z. B. `Breite × Tiefe`) |
| Wert | Numerisch (vom Widget berechnet) |
| Einheit | Text |
| Notiz | Text |
| Sortierung | Numerisch |

**Tags** (Zeiterfassung)
| Spalten-ID | Typ |
|---|---|
| Name | Text |
| Farbe | Text (z. B. #7c5cdb) |
| Beschreibung | Text |
| Aktiv | Toggle |

**Zeiteintraege** (Zeiterfassung)
| Spalten-ID | Typ |
|---|---|
| Projekt | Referenz → Projekte (Spalte anzeigen: Projektname) |
| Datum | Datum |
| Start | Text (hh:mm, leer bei reiner Dauer) |
| Ende | Text (hh:mm) |
| Dauer_h | Numerisch (Stunden, z. B. 1,5) |
| LPH | Ganzzahl (Leistungsphase 1–9) |
| Tags | Referenzliste → Tags (Spalte anzeigen: Name) |
| Notiz | Text |
| Person | Text |
| Laeuft | Toggle (Timer läuft) |
| Aufgabe | Referenz → Aufgaben (ab 3.0, Spalte anzeigen: Titel) |
| Kalender_ID | Text (ab 4.4, übernommener Kalendertermin, vom Widget gepflegt) |

**Aufgaben** (ab 3.0)
| Spalten-ID | Typ |
|---|---|
| Titel | Text |
| Projekt | Referenz → Projekte (Spalte anzeigen: Projektname) |
| LV | Referenz → Leistungsverzeichnisse (Spalte anzeigen: LV_Bezeichnung) |
| Status | Auswahl: offen, in Arbeit, warten, erledigt |
| Faellig | Datum |
| Uhrzeit | Text (hh:mm) |
| Prioritaet | Toggle (wichtig) |
| Person | Text (zuständig) |
| LPH | Ganzzahl (Leistungsphase 1–9) |
| Taetigkeit | Referenz → Tags (Spalte anzeigen: Name) |
| Schaetzung_h | Numerisch (Stunden) |
| Teilschritte | Text (JSON, vom Widget gepflegt) |
| Notiz | Text |
| Wiederholung | Auswahl: täglich, wöchentlich, monatlich |
| Erledigt_am | Datum |
| Erstellt | Datum |
| Beginn | Datum (ab 4.0, leer = nicht im Bauzeitenplan) |
| Ende | Datum (ab 4.0, leer = Meilenstein) |
| Gruppe | Text (ab 4.0, z. B. Planung, Ausführung) |
| Folgt_auf | Referenzliste → Aufgaben (ab 4.0, Spalte anzeigen: Titel) |
| Fortschritt | Numerisch (ab 4.0, 0–100 %) |
| Gewerk | Referenz → Gewerke (ab 4.2, Spalte anzeigen: Name) |

Status leer = keine Aufgabe (Notiz oder nur Plan).

### Gewerke (ab 4.2)
| Spalte | Typ |
|---|---|
| Nr | Text (Sortierung, z. B. 03) |
| Name | Text |
| Farbe | Text (z. B. #2f6fd0) |
| KG_DIN276 | Text |
| VOB_C | Text |
| Ausgeblendet | Umschalter (nicht mehr in Auswahllisten) |

### Kalender (ab 4.4)
| Spalte | Typ |
|---|---|
| Name | Text |
| Person | Text (leer = für alle) |
| Url | Text (ICS-Link, webcal:// oder https://) |
| Abruf | Numerisch (Zeitpunkt des letzten Abrufs, vom Widget gesetzt) |
| Ausgeblendet | Text (ausgeblendete Termine, vom Widget gepflegt) |
| Termine | **Formel** (Text): holt den Link mit `REQUEST` und gibt die Termine als JSON zurück. Die Formel steht in `kalender.js` (`KAL_FORMULA`). |

### Vergabe (ab 4.5)
**Firmen**
| Spalte | Typ |
|---|---|
| Name, Strasse, PLZ, Ort, Ansprechpartner, E_Mail, Telefon | Text |
| Gewerke | Referenzliste → Gewerke (ohne Tabelle Gewerke: Text) |
| Aktiv | Umschalter |
| Excel_Zuordnung | Text (gemerkte Spaltenzuordnung, vom Widget gepflegt) |

**Angebote**
| Spalte | Typ |
|---|---|
| LV | Referenz → Leistungsverzeichnisse |
| Firma | Referenz → Firmen |
| Kuerzel | Text (A, B, C …) |
| Art | Auswahl: Haupt, Neben |
| Status | Auswahl: angefragt, abgegeben, geprüft, Zuschlag, Absage, kein Angebot, ausgeschlossen |
| Angefragt_am, Bindefrist | Datum |
| Eingang | Datum und Uhrzeit (Europe/Berlin) |
| Quelle | Auswahl: Bieter-Excel, Excel, CSV, GAEB, Hand |
| Datei, Nachlass_Bedingung, Pruefvermerk, Ausschluss_Grund | Text |
| Summe_lt_Bieter, Nachlass_Prozent, Nachlass_Betrag, Skonto_Prozent, Skonto_Tage | Numerisch |
| Nachlass_erfuellt | Umschalter |
| Pruefung, Verlauf | Text (JSON, vom Widget gepflegt) |

**Angebotspreise** (ein Datensatz je Angebot und Position)
| Spalte | Typ |
|---|---|
| Angebot | Referenz → Angebote |
| Position | Referenz → Positionen |
| EP, GB_lt_Bieter | Numerisch (EP leer = Preis fehlt) |
| Enthalten, Hingenommen, Geprueft | Umschalter |
| Bemerkung | Text (Vermerke mit Datum) |
| GB | **Formel:** `ROUND(($Position.Menge or 0) * ($EP or 0), 2)` |

**Leistungsverzeichnisse** zusätzlich: Wertungsregeln (Text, JSON), Nebenangebote_zugelassen (Umschalter).

## Anhang B: Wenn etwas nicht klappt
| Problem | Lösung |
|---|---|
| „Die Grist-Daten konnten nicht geladen werden“ | Die Zugriffsebene des Widgets steht nicht auf **Vollständiger Dokumentenzugriff** (Schritt 3.5). |
| Das Widget bleibt weiß | Die URL prüfen und direkt im Browser öffnen. Mit `?demo` am Ende muss die Demo erscheinen. |
| Drucken öffnet nichts | Pop-ups für die Grist-Seite erlauben. |
| Keine Seitenzahlen im PDF | Chrome oder Edge verwenden (ab Version 131). |
| Nach einem Update erscheint ein gelber Hinweis | Eine neue Version braucht neue Spalten: auf **Jetzt anlegen** klicken. |
| Falsche Zahl statt Name in Referenzspalten | siehe Schritt 12 |

## Anhang C: Das bisherige Dokument „LV GPT 0.21.3“ weiterverwenden
Das geht auch: Im alten Dokument beim Widget „LV DRUCK“ die URL auf den neuen LV-Editor umstellen (Schritt 3.4–3.5) und dann auf **Jetzt anlegen** klicken. Dabei kommen 7 fehlende Spalten dazu.
Beim ersten Ändern nummeriert das Widget die alten Positionen ins neue Schema um, also aus `01.01` wird `01.0010`. Vorher am besten eine Kopie des Dokuments anlegen.
