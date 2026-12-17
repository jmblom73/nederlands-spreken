# Spreken · latihan bicara bahasa Belanda

Kleine web-app om Nederlands te leren spreken (A2–B1), voor Indonesische leerlingen. Hoort bij de app *Nederlands Oefenen*.

- Zinnen en teksten nazeggen met spraakherkenning van de browser (nl-NL, Chrome of Edge, internet nodig)
- Spreektaken zoals het examen, met opname (WAV) en versturen via WhatsApp
- Woordparen voor de uitspraak

App: https://jmblom73.github.io/nederlands-spreken/

Bouwen: `node bron/tools/extract.js <nederlands-oefenen.html> <materi.json> bron/tools/data.json`, daarna
`python3 bron/tools/build.py bron/src/index.html bron/tools/data.json index.html`. Test: `node bron/test/flow.js . <map-voor-screenshots>`.

© 2026 jmblom73
