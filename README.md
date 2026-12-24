# wayne3615.github.io

The personal website of Stephen Wezena, live at https://wayne3615.github.io/.

It is a plain static site. GitHub Pages serves the `main` branch as it is.

- `index.html` holds all the text.
- `site.css` holds the styles. The colours are named at the top.
- `app.js` runs the scrolling, the thesis story and the small project demos.
- `scenes.min.js` draws the two 3D scenes: the flight from space and the thesis map. It is built from `src`.
- `study-data.js` holds the pollution scores, 52 districts by 72 months, from the [galamsey-monitoring](https://github.com/Wayne3615/galamsey-monitoring) repository, with simplified district outlines.
- `img` and `fonts` hold the pictures and the fonts. The flight loads the small `-t` pictures first, then the sharper ones.

After changing `site.css`, `app.js` or `scenes.min.js`, raise the `?v=` number beside its name in `index.html`, so returning visitors get the new file.

To preview it, run `python3 -m http.server` in this folder and open http://localhost:8000.

Text, styles and `app.js` can be edited directly. Only a change in `src` needs a rebuild:

    npm install --no-save three@0.188.0 esbuild@0.28.2
    npx esbuild src/main.js --bundle --minify --format=iife --outfile=scenes.min.js

The small project demos are illustrations and don't show real model output. The thesis map and scores use the thesis data.

## Credits

- Earth pictures: NASA Blue Marble and Black Marble, by way of the [three-globe](https://github.com/vasturiano/three-globe) examples.
- Ghana pictures: Copernicus Sentinel-2 data, 2018 to 2026, changed for display, and the [ESA WorldCover](https://esa-worldcover.org/) 2021 mosaic, CC BY 4.0.
- Terrain: Copernicus DEM, 30 m, with heights exaggerated.
- District outlines: geoBoundaries, CC BY 4.0, merged to the 2012 districts used in the thesis.
- Fonts: Newsreader and Instrument Sans, SIL Open Font License. 3D library: three.js, MIT. The licences are in `licences`.
