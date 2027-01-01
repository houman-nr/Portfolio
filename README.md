# Mohammad Norasteh

[Visit the portfolio](https://houman-nr.github.io/Portfolio/)

A terminal-style portfolio with in-page project demos, research reports and a downloadable CV. The site runs directly from GitHub Pages. It uses plain HTML, CSS and JavaScript.

## Navigation

Follow the links or press `/` to focus the command line. Type `help` for shortcuts, `ls` to list the projects or `open transfermarkt` to jump to the first demo. Press Escape to dismiss the command list. These shortcuts only navigate the portfolio and use no shell or backend.

## Project files

- `index.html`, `style.css` and `app.js` contain the page, layout, navigation and command line.
- `network.js` draws a stylized network map with [Natural Earth land data](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/). The routes are illustrative.
- `plates/` contains the original SVG illustrations.
- `demos/` loads one project at a time. Each preview links to the source files behind its data. The motor demo uses the original compiled firmware in the [AVR8js](https://github.com/wokwi/avr8js) CPU emulator. Its MIT license is included in `demos/avr8js.js`.

[JetBrains Mono](https://www.jetbrains.com/lp/mono/) is bundled under the [SIL Open Font License](JetBrainsMono-LICENSE.txt).
