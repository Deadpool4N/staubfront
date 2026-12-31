#!/usr/bin/env python3
"""Baut das Spiel: Quelltexte aus src/ werden zu docs/spiel/index.html zusammengesetzt. Aufruf: python3 build.py"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parent
TEILE = ['00-setup', '01-geo', '02-material', '03-render', '04-world', '045-air-models', '05-fx', '06-gun', '065-arms', '07-soldier',
         '08-audio', '085-rec', '086-eco', '087-tank', '0882-squad', '088-units', '0885-air', '0889-map', '0895-net', '09-game']

def seite():
    s = (root / 'src/page.html').read_text('utf-8')
    s = s.replace('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js', '../vendor/three.module.min.js')
    s = re.sub(r'<link rel="preconnect"[^>]*>\n<link rel="stylesheet" href="https://fonts[^>]*>', '<link rel="stylesheet" href="../fonts/fonts.css">', s)
    s = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="Staubfront: 3D-Shooter direkt im Browser. Allein mit deinem Trupp oder im Koop mit bis zu vier Leuten.">\n<link rel="icon" href="../icon.svg" type="image/svg+xml">', s)
    return s.replace('<script type="module">', '<script>window.STAUB=Object.assign({peer:"../vendor/peerjs.min.js"},window.STAUB_TEST)</script>\n<script type="module">', 1)

def stempel():
    """Hängt den Dateien vom Schnittraum eine Versionsnummer an, damit der Browser nie alte und neue Teile mischt."""
    ort = root / 'docs/schnitt'
    roh = {f: re.sub(r'(schnitt|auswahl|stimme)\.js\?v=\w+', r'\1.js', f.read_text('utf-8')) for f in sorted([*ort.glob('*.js'), *ort.glob('*.html')])}
    v = hashlib.sha1(''.join(roh.values()).encode()).hexdigest()[:8]
    for f, t in roh.items():
        f.write_text(re.sub(r'''(["'](?:\./)?(?:schnitt|auswahl|stimme)\.js)(?=["'])''', rf'\1?v={v}', t), 'utf-8')
    print('Schnittraum Version', v)

if __name__ == '__main__':
    html = seite() + ''.join((root / f'src/{t}.js').read_text('utf-8') for t in TEILE) + '</script></body></html>\n'
    ziel = root / 'docs/spiel/index.html'
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(html, 'utf-8')
    print(f'{ziel.relative_to(root)}: {len(html) // 1024} KB')
    stempel()
