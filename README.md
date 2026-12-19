# Izhar Rahman portfolio

A plain HTML site. No build step.

- `index.html`: all text
- `style.css`: colours and layout
- `viewer.js`: the 3D viewers
- `heat.js`: the live heat equation demo and the page map on the right edge
- `models/`, `img/`: 3D models, pictures and video
- `vendor/`: three.js (MIT licence, see `vendor/LICENSE`)

To preview on your computer, run `python -m http.server` in this folder and open http://localhost:8000.
Opening `index.html` directly shows the page, but the 3D models need a server.
