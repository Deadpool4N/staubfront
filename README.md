# Staubfront

3D-Shooter, der direkt im Browser läuft. Du hältst eine zerstörte Wüstenstadt gegen acht Wellen Soldaten oder ohne Ende, allein mit deinem Trupp oder im Koop mit bis zu vier Leuten.

**[Jetzt spielen](https://deadpool4n.github.io/staubfront/)**

![Blick auf die Kreuzung im Abendlicht](docs/bilder/vorschau.jpg)

## Was drin ist

- Sieben Waffen vom Sturmgewehr bis zum Raketenwerfer, dazu Verbesserungen im Shop
- Ein Trupp mit drei Soldaten am Anfang und bis zu zwölf, wenn du welche dazukaufst
- Kampfmesser mit lautlosen Kills von hinten, dazu eine Machete im Shop
- Blut in drei Stufen: Brutal, Normal oder Aus
- Stacheldraht, Sandsäcke, Minen, Sprengfässer und Geschütze zum Aufstellen
- Handy-Steuerung mit Zielhilfe
- Trillerpfeife mit fünf Kommandos und vier weiteren zum Freischalten
- Eigene Ausrüstung für jeden Soldaten, vom Helm bis zum Maschinengewehr
- Soldaten, die Gegner melden, dich verbinden und dir hochhelfen
- Endlos-Modus: Wellen ohne Ende, jede härter als die davor, mit eigenem Rekord
- Hinlegen für ruhigeres Zielen und weniger Treffer
- Ein Panzer zum Einsteigen
- Jets, die angreifen, und ein eigener Luftschlag per Funk
- Koop mit Raum-Code und Wiederbeleben, ganz ohne Computer-Soldaten an eurer Seite
- Aufnahmeknopf für Bild, Spielton und Mikrofon

Punkte, Rang und Käufe speichert der Browser auf deinem Gerät.

## Steuerung

| Taste | Wirkung |
|---|---|
| W A S D | Laufen und fahren |
| Maus links / rechts | Schießen / Zielen |
| 1 bis 8, Mausrad | Waffe wechseln |
| 3 | Trillerpfeife, danach die Nummer vom Kommando |
| F | Messer |
| H | Heilen lassen |
| T | Bauen, dann R zum Drehen und F zum Einpacken |
| N | Nächste Welle sofort starten |
| R, G, X | Nachladen, Granate, Granatwerfer |
| Umschalt, C, Leertaste | Rennen, Ducken, Springen |
| Y oder L | Hinlegen und aufstehen |
| E | Panzer, halten zum Verbinden und Aufhelfen |
| Q | Funk |
| B | Shop |
| V | Aufnehmen |
| P | Pause mit Grafik, Ton und Blut |

## Koop

Einer öffnet einen Raum und schickt den Link weiter. Die Browser verbinden sich danach direkt miteinander (WebRTC). Den ersten Kontakt vermittelt der kostenlose öffentliche Server von [PeerJS](https://peerjs.com). Bei einer Direktverbindung sehen die Mitspieler technisch die IP-Adresse der anderen, also teil den Link nur mit Leuten, die du kennst.

Im Koop gibt es keinen Trupp und keine Verstärkung, ihr seid auf euch gestellt. Der Gastgeber berechnet Gegner und Wellen. Verlässt er das Spiel, endet die Runde für alle.

## Zusammen mit Roblox

Staubfront gibt es auch als zensierte Fassung für Roblox. Leute aus dem Browser können dort als Gäste mitspielen: im Koop-Menü auf „Mit Roblox-Spielern spielen“. Das läuft über den kleinen Vermittler in [`relais/`](relais/).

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
| `relais/` | Vermittler zwischen Roblox und Browser (Cloudflare Worker) |
| `docs/vendor/` | [three.js](https://threejs.org) und [PeerJS](https://peerjs.com), beide MIT-Lizenz |
| `docs/fonts/` | Barlow Semi Condensed und Saira Stencil One, beide SIL Open Font License |

Das Spiel zeigt Gewalt und viel Blut und ist deshalb ab 18. Vor dem Start fragt es, ob du alt genug bist. Eine offizielle Altersprüfung gibt es nicht. Blut lässt sich in der Pause ausschalten. Stadt und Armeen sind erfunden.
