# wayne3615.github.io

The personal website of Stephen Wezena, live at https://wayne3615.github.io/.

It is a plain static site with no build step. GitHub Pages serves the `main` branch as it is.

- `index.html` holds all the text.
- `assets/site.css` holds the styles. The colours are named at the top.
- `assets/site.js` draws the hero grid, the maps and the charts.
- `assets/study-data.js` holds the pollution scores, 52 districts by 72 months, from the [galamsey-monitoring](https://github.com/Wayne3615/galamsey-monitoring) repository, with simplified district outlines.
- `assets/img` and `assets/fonts` hold the drawings and the fonts.

To preview it, run `python3 -m http.server` in this folder and open http://localhost:8000.

## Credits

- Fonts: Ojuju and Atkinson Hyperlegible Next, both under the SIL Open Font License. The licences are in `assets/fonts`.
- District outlines: geoBoundaries, CC BY 4.0, merged to the 2012 districts used in the thesis.
- Satellite data: modified Copernicus Sentinel data, 2019 to 2024, through Google Earth Engine.
