# PROJECT US Privat v2 – ausgeführte Abschlussprüfung

## Ergebnis

40 automatisierte Tests bestanden, 0 fehlgeschlagen, 0 übersprungen. Abschließender vollständiger Chromium-Browserlauf bestanden, ohne JavaScript-Ausnahmen. Keine Veröffentlichung vorgenommen. Dieses Paket ersetzt das frühere technische Korrekturpaket.

## Tatsächlich geprüft

- Passwort-Einrichtung und Übernahme gültiger alter Browserdaten. Danach nur project-us-vault-v1 im Speicher, keine Klartextkopie der Testnotizen.
- Falsches Passwort abgewiesen, richtiges Passwort stellt Daten wieder her. Sperren entfernt private DOM-Inhalte.
- Sechs Bereiche im mobilen 390-Pixel-Viewport erreichbar, kein horizontaler Überlauf. Warme dunkle Originalgestaltung visuell geprüft.
- Geschenk anlegen/bearbeiten/löschen, Vertrauensnotizen, Erinnerungen und Zukunftswünsche speichern. Gesprächsnotizen über Navigation erhalten; Script-ähnliche Eingaben bleiben Text.
- Dates sortiert angezeigt und korrekten Originaleintrag gelöscht.
- Maps-Suchparameter und separate Kartenfreigabe. Vor Zustimmung keine Drittanbieter-Anfragen. Bei der Einbettungsprüfung wurde Googles Antwort kontrolliert abgefangen; keine behauptete Live-Orts-/Verfügbarkeitsprüfung.
- Lokaler Regel-Planungshelfer erzeugt Ablauf, Links und Reservierungsentwurf; kein Versand und keine Buchung.
- Wechselnder Intimitätsimpuls, manuell weiterschalten und Zwei-Tage-Einstellung.
- Echter Download und bestätigter Import einer verschlüsselten Sicherung. Kalenderdatei mit jährlichem Termin und Erinnerung tatsächlich heruntergeladen.
- Echter Offline-Neustart einschließlich Passwort-Entschlüsselung unter /project-us/ wie auf GitHub Pages.
- Quellenidentität und vorhandene Belege der acht Wochenbeiträge geprüft. Grundlage sind öffentliche PubMed-Abstracts, keine vollständige systematische Studienbewertung.

## Geschlossener Review-Befund B1

Der zusätzliche Review erkannte, dass zwei gleichzeitig entsperrte Fenster alte Gesamtstände gegenseitig überschreiben konnten. Behoben durch Prüfung des zuletzt gelesenen verschlüsselten Speicherstands vor jedem Commit und browserseitige Web-Locks-Serialisierung, wenn verfügbar. Bei Konflikt wird der Schreibvorgang verworfen und eine sichtbare Fehlermeldung angezeigt. Dann sperren und erneut entsperren; nicht blind erneut speichern.

Nachweis: tests/v2-conflict.test.cjs zuerst fehlgeschlagen, danach bestanden. Zusätzlich echte zwei Chrome-Seiten geprüft: veralteter Schreiber abgewiesen, vorher erfolgreich gespeicherte Notiz erhalten, bei gleichzeitigen Schreibversuchen genau ein erfolgreicher Commit. qa/v2-browser-conflict-result.json dokumentiert das Ergebnis mit verfügbarer Web-Locks-API. Ohne Web Locks bleibt die Standprüfung aktiv; vollständige Gleichzeitigkeit auf solchen Browsern ist nicht separat abgenommen.

## Reproduzieren

JavaScript: Node.js 22 empfohlen, `node --test tests/*.test.cjs`.
Browser: Python-Umgebung mit kostenlosem Playwright und installiertem Google Chrome; `python3 qa/serve_subpath.py` starten. Dann `python qa/v2_browser_gate.py`, `python qa/v2_browser_flow.py` und `python qa/v2_browser_conflict.py` in dieser Umgebung. Browserberichte enthalten ausschließlich synthetische Testdaten. Die Test-Passwörter sind keine eingebauten App-Passwörter.

## Grenzen

Kein unabhängiges Sicherheitsaudit und kein echter iPhone-/Safari-Test. Keine Cloud-Synchronisierung, keine automatische Buchung und kein kostenpflichtiger KI-Dienst. Wochenwissen rotiert eine kuratierte Bibliothek statt automatisch neue Forschung zu beschaffen. Kalenderexport ist bewusst unverschlüsselt; persönliche Backups und Kalenderdateien niemals ins öffentliche Repository hochladen. Passwortverlust und Löschen der Browserdaten erfordern ein nutzbares Backup.
