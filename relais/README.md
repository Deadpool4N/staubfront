# Vermittler zwischen Roblox und Webseite

Roblox-Server und Browser können nicht direkt miteinander reden. Dieser kleine Dienst steht dazwischen und reicht die Spieldaten weiter.

[![Bei Cloudflare einrichten](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Deadpool4N/staubfront/tree/main/relais)

## Einrichten

1. Klick auf den Knopf oben und melde dich bei Cloudflare an. Der Gratis-Tarif reicht.
2. Denk dir einen langen Schlüssel aus, mindestens 20 Zeichen, und trag ihn bei `SCHLUESSEL` ein. Teil ihn mit niemandem.
3. Nach dem Einrichten zeigt Cloudflare eine Adresse, die auf `workers.dev` endet. Öffne sie. Dort muss stehen: „Der Staubfront-Vermittler läuft.“
4. Öffne in Roblox Studio `ServerScriptService` → `Server` → `Web` und trag oben Adresse und Schlüssel ein.
5. Trag die Adresse in `build.py` bei `relais` ein und bau die Webseite neu. Danach erscheint im Koop-Menü der Knopf „Mit Roblox-Spielern spielen“.

## Was weitergereicht wird

Positionen, Schüsse, Treffer und aufgestellte Sachen. Keine Namen, kein Chat. Gespeichert wird nichts.

Pro Roblox-Server können drei Leute aus dem Browser mitspielen. Verbindungen nimmt der Dienst nur von der Adresse an, die in `wrangler.jsonc` bei `ERLAUBT` steht.

## Grenzen

Im Gratis-Tarif reicht es für ungefähr fünf Stunden gemeinsames Spielen pro Tag. Danach geht es am nächsten Tag weiter. Browser-Spieler sehen die anderen etwa eine Viertelsekunde verzögert. Panzer, Jets, Funk, Sprengfässer und Geschütze gibt es im Roblox-Raum nicht.
