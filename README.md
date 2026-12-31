# Staubfront

3D-Shooter, der direkt im Browser läuft. Du hältst eine zerstörte Wüstenstadt gegen acht Wellen Soldaten, allein mit deinem Trupp oder im Koop mit bis zu vier Leuten.

**[Jetzt spielen](https://deadpool4n.github.io/staubfront/)**

![Blick auf die Kreuzung im Abendlicht](docs/bilder/vorschau.jpg)

## Was drin ist

- Sieben Waffen vom Sturmgewehr bis zum Raketenwerfer, dazu Verbesserungen im Shop
- Ein Trupp mit drei Soldaten am Anfang und bis zu zwölf, wenn du welche dazukaufst
- Trillerpfeife mit fünf Kommandos und vier weiteren zum Freischalten
- Eigene Ausrüstung für jeden Soldaten, vom Helm bis zum Maschinengewehr
- Soldaten, die Gegner melden, dich verbinden und dir hochhelfen
- Ein Panzer zum Einsteigen
- Jets, die angreifen, und ein eigener Luftschlag per Funk
- Koop mit Raum-Code und Wiederbeleben
- Aufnahmeknopf für Bild, Spielton und Mikrofon
- [Schnittraum](https://deadpool4n.github.io/staubfront/schnitt/), der aus der Aufnahme automatisch ein Video mit den besten Kills und Untertiteln macht

Punkte, Rang und Käufe speichert der Browser auf deinem Gerät.

## Steuerung

| Taste | Wirkung |
|---|---|
| W A S D | Laufen und fahren |
| Maus links / rechts | Schießen / Zielen |
| 1 bis 8, Mausrad | Waffe wechseln |
| 3 | Trillerpfeife, danach die Nummer vom Kommando |
| H | Heilen lassen |
| R, G, X | Nachladen, Granate, Granatwerfer |
| Umschalt, C, Leertaste | Rennen, Ducken, Springen |
| E | Panzer, halten zum Verbinden und Aufhelfen |
| Q | Funk |
| B | Shop |
| V | Aufnehmen |
| P | Pause mit Grafik, Ton und Blut |

## Koop

Einer öffnet einen Raum und schickt den Link weiter. Die Browser verbinden sich danach direkt miteinander (WebRTC). Den ersten Kontakt vermittelt der kostenlose öffentliche Server von [PeerJS](https://peerjs.com). Bei einer Direktverbindung sehen die Mitspieler technisch die IP-Adresse der anderen, also teil den Link nur mit Leuten, die du kennst.

Der Gastgeber berechnet Gegner, Trupp und Wellen. Verlässt er das Spiel, endet die Runde für alle.

## Schnittraum

Der Aufnahmeknopf schreibt mit, wann welcher Kill passiert, und legt deine Stimme als eigene Spur in die Videodatei. Der Schnittraum sucht daraus die besten Stellen, erkennt das Gesagte und baut ein fertiges MP4, hochkant oder quer.

Alles läuft im Browser, die Aufnahme verlässt den Rechner nicht. Beim ersten Mal lädt die Seite das Sprachmodell [Whisper](https://github.com/openai/whisper) von Hugging Face und [Transformers.js](https://github.com/huggingface/transformers.js) von jsDelivr. Lesen und Schreiben der Videos übernimmt [Mediabunny](https://mediabunny.dev) (MPL 2.0). Am besten geht es mit Chrome oder Edge am PC.

## Selbst bauen

Alles im Spiel entsteht aus Code: Häuser, Soldaten, Waffen, Texturen und Klänge. Es gibt keine Modelle oder Fotos zum Herunterladen.

```bash
python3 build.py                 # setzt src/ zu docs/spiel/index.html zusammen
python3 -m http.server -d docs   # danach http://localhost:8000 öffnen
```

| Ordner | Inhalt |
|---|---|
| `src/` | Quelltexte, nach Themen nummeriert |
| `docs/` | Die fertige Webseite für GitHub Pages |
| `docs/spiel/` | Das gebaute Spiel, nicht von Hand ändern |
| `docs/schnitt/` | Der Schnittraum: Auswahl, Spracherkennung und Videobau |
| `docs/vendor/` | [three.js](https://threejs.org) und [PeerJS](https://peerjs.com), beide MIT-Lizenz, und [Mediabunny](https://mediabunny.dev), MPL 2.0 |
| `docs/fonts/` | Barlow Semi Condensed und Saira Stencil One, beide SIL Open Font License |

Das Spiel zeigt Gewalt und Blut. Blut lässt sich in der Pause ausschalten. Stadt und Armeen sind erfunden.
