PROJECT US – privater Begleiter, kostenlose statische Web-App

App-Dateien (alle gemeinsam veröffentlichen):
index.html, styles.css, core.js, vault.js, content.js, app.js, sw.js,
manifest.json und assets/.

Keine laufenden App-/API-Gebühren und keine Cloud-Konten für den gelieferten
Funktionsumfang. Öffentliche Programmdateien, private lokal verschlüsselte
Einträge. Kein serverseitiger Login und keine automatische Synchronisierung.

Start:
  python3 -m http.server 8765 --bind 127.0.0.1
Dann http://127.0.0.1:8765/ im Browser öffnen.
Datei-Doppelklick (file://) wird nicht als verlässlicher Betriebsweg unterstützt.
WebCrypto und Service Worker benötigen HTTPS oder einen lokalen Testserver.
Für iPhone-Homescreen: über HTTPS in Safari öffnen > Teilen > Zum Home-Bildschirm.

Veröffentlichung, Datensicherung und Grenzen:
  VEROEFFENTLICHEN.md

Das Passwort wird beim ersten Öffnen selbst festgelegt. Kein Passwort per
Telegram schicken. Es gibt keine Wiederherstellung; verschlüsselte Backups
und das Passwort getrennt sicher aufbewahren. Alte Klartext-Backups nicht
ins öffentliche Repository hochladen.

Google Maps: bewusste externe Suche / eingeblendete Karte, keine bezahlte
Places-API und keine eigenen garantierten Live-Ortsdaten.
Planungshelfer: lokale Regeln, keine KI, kein automatisches Reservieren.
Wochenwissen: rotierende kuratierte Quellenbibliothek, keine selbstständige
wöchentliche Recherche oder garantierte Beziehungswirkung.
Kalender: manueller ICS-Import, kein Push-Dienst der Website.

Entwicklung und Tests (nicht für den Betrieb erforderlich):
Node.js für die aktuellen automatisierten JavaScript-Tests; Python/Playwright
nur für die lokale Browser-Abnahme. Die Web-App selbst benötigt keine
Installation von Paketen. Ein separater ursprünglicher v1-Quellstand mit
seinen Tests ist in der lokalen Entwicklungsakte unter qa/v1-before-expansion/
archiviert, aber bewusst nicht Teil des Veröffentlichungspakets.

Prüfumfang und Ergebnisse stehen in qa/ sowie im aktuellen Projektstatus.
Ein echter Safari-/iPhone-Test und ein unabhängiges Sicherheitsaudit werden
nicht durch lokale Chromium- und funktionale Verschlüsselungstests ersetzt.
