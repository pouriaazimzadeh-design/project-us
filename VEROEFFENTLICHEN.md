# PROJECT US – kostenlos veröffentlichen und privat nutzen

## Was kostenlos bleibt

Die App besteht aus statischen Dateien ohne kostenpflichtige API und ohne Abonnement. Deine vorhandene öffentliche GitHub-Pages-Adresse kann weiterverwendet werden. Es ist kein bezahlter Server für den hier gelieferten Funktionsumfang erforderlich.

Google-Maps-Suchlinks benötigen keinen API-Schlüssel und erzeugen keine Google-Maps-Platform-Nutzungsgebühren. Sie liefern der App allerdings keine eigenen Ortsdaten oder Reservierungsverfügbarkeiten zurück. Referenz: https://developers.google.com/maps/documentation/urls/get-started

## Vor dem Update

1. In der bisherigen App **Mehr → Backup exportieren**. Die alte JSON-Sicherung enthält persönliche Inhalte im Klartext: sicher aufbewahren und niemals ins öffentliche Repository laden.
2. Die neue ZIP-Datei vollständig entpacken.
3. Persönliche Backup-Dateien niemals zusammen mit den App-Dateien hochladen.

## Auf GitHub veröffentlichen

1. https://github.com/pouriaazimzadeh-design/project-us öffnen und anmelden.
2. Auf `main` **Add file → Upload files** wählen.
3. Diese Dateien direkt auf die oberste Repository-Ebene hochladen und vorhandene gleichnamige Dateien ersetzen:
   - `index.html`
   - `styles.css`
   - `core.js`
   - `vault.js`
   - `content.js`
   - `app.js`
   - `sw.js`
   - `manifest.json`
4. Zusätzlich den Ordner `assets/` mit den beiden App-Icons hochladen. Es darf kein weiterer äußerer Ordner zwischen Repository und `index.html` entstehen.
5. Änderungen bestätigen, z. B. mit `PROJECT US – privater Begleiter mit Passwort und Wochenimpulsen`.
6. Unter **Actions** / **Settings → Pages** auf die erfolgreiche Veröffentlichung achten.
7. Die App bei bestehender Internetverbindung laden. Alle alten App-Tabs und eine gegebenenfalls laufende Homescreen-App schließen und erneut öffnen. Der neue Service Worker aktiviert regulär nach Schließen alter kontrollierter Seiten. Nicht pauschal Website-Daten löschen.

Die Entwicklungsdateien und Testnachweise werden für die Veröffentlichung nicht benötigt. Der Nutzer veröffentlicht selbst; Hermes hat nichts online gestellt.

## Passwort und persönliche Daten

Beim ersten Start ein eigenes langes, einmaliges Passwort mit mindestens zwölf Zeichen festlegen. Das Passwort wird weder an GitHub noch an Hermes oder einen Server gesendet. Es schützt die lokal verschlüsselten App-Daten auf diesem Browser/Gerät; die öffentliche Seite selbst bleibt als Programmcode abrufbar.

Es gibt keinen zentralen Account, keine automatische Synchronisierung und keine Passwort-Wiederherstellung. Ein vergessenes Passwort kann nicht per E-Mail zurückgesetzt werden. Deshalb Passwort sicher im eigenen Passwortmanager und regelmäßig eine verschlüsselte Sicherung außerhalb der App aufbewahren.

Bisherige gespeicherte Einträge werden beim Einrichten des Passworts übernommen, wenn sie gültig und in diesem Browser vorhanden sind. **Besondere Tage bitte einmal prüfen und neu eintragen:** In der alten App waren Geburtstag und Hochzeitstag fest im Programmcode hinterlegt und deshalb nicht Teil der JSON-Datensicherung. Die neue Version verwendet dafür deine frei konfigurierbaren, verschlüsselten Einträge unter „Tage“. Der bisherige lokale Klartextbestand wird erst nach erfolgreicher verschlüsselter Speicherung entfernt. Das löscht keine zuvor heruntergeladenen Klartext-Backups: diese separat schützen beziehungsweise nach Prüfung selbst löschen.

Bei einem Gerätewechsel die verschlüsselte Sicherung importieren; dazu wird ihr ursprüngliches Passwort benötigt. Alle Website-Daten zu löschen entfernt auch den lokalen verschlüsselten Bestand. Ohne Backup gehen die Daten dann verloren.

Verschlüsselung ist kein Schutz vor Schadsoftware, einem manipulierten Hosting-Code oder Zugriff während einer entsperrten Sitzung. Es wurde eine funktionale Prüfung durchgeführt, kein unabhängiges Sicherheitsaudit.

## Maps, Planungshelfer, Kalender und Wochenwissen

- Google Maps wird erst nach eigener Aktion geöffnet beziehungsweise eingeblendet. Dabei erhält Google die eingegebene Suche und technische Verbindungsdaten. Keine vertraulichen Beziehungsnotizen in Suchfelder eingeben.
- Der lokale Planungshelfer ist **keine generative KI**. Er bereitet Vorschläge, Suchlinks, Checklisten und Reservierungstexte vor. Er kennt keine live freien Tische, verschickt keine Nachrichten und führt keine Buchung durch. Reservieren musst du über den verlinkten Anbieter selbst.
- Eine Kalenderdatei muss selbst in den Kalender importiert werden. Erinnerungsanzeige und -zeit hängen anschließend von der jeweiligen Kalender-App ab; das ist kein Push-Dienst der Website.
- Tages- und Intimitätsimpulse wechseln aus einer eingebauten Bibliothek. Der Wochenbereich zeigt je Woche einen anderen kuratierten Beitrag mit Studienquellen und Grenzen. Es wird nicht automatisch jede Woche neue Forschung gesucht oder veröffentlicht. Nach Ende der Bibliothek wiederholen sich Beiträge.
- Beziehungspflege erfordert langfristig beide Beteiligten. Übungen sind freiwillige Anregungen, keine Erfolgsgarantie, Therapie oder Mittel zur Kontrolle der Partnerin. Bei Gewalt, Angst oder Druck steht Sicherheit vor Paarübungen.
