# Desert Tank Patrol

The original browser arcade tank game, repaired in place. Its four encounters,
weapons, enemy/boss balance, scoring, soundtrack, bonus round and chess ending
remain intact. The existing desert palette and vehicle silhouettes are retained.

## Files

- `index.html` — the existing game engine, UI and canvas rendering
- `tank-game.html` — identical alternate entry point, retained for existing links
- `motion-controls.js` — optional, isolated sensor adapter
- `theaters.js` — reusable environments and the original campaign encounters
- `tests/` — motion, campaign and browser regression checks
- [Repair notes](docs/repair-notes.md) — history, reproduced failures and validation
- [Adding theaters](docs/theaters.md) — data structure and extension examples

## Play online

https://chipnesser.github.io/TANK-BATTLE/

## Run locally

Open `index.html` in a browser, keeping both JavaScript files beside it. No build
or runtime dependencies are needed. Alternatively, run `python3 -m http.server
8777 --bind 127.0.0.1` in this folder and open `http://127.0.0.1:8777`.

Keyboard works at every window size, including on a tablet with a keyboard:
W/S or Up/Down move; A/D turn; Left/Right aim the turret; tap/hold Space fires
or charges; R reloads; P pauses. Mouse click/hold on the battlefield also fires
or charges.

**Touch:** put your left thumb down anywhere on the lower-left of the screen and
a joystick appears under it — push to drive and turn. The turret auto-aims at
the nearest enemy ahead; tap Fire to shoot, hold it to charge a mega blast.

**Tilt (optional, off by default):** tap **Tilt**, allow motion access, then
steer by tilting the device like a steering wheel. Your left thumb still drives
forward and back; a firm sideways push on the stick overrides tilt. Level is
straight ahead, so how far back you recline the device never matters and there
is nothing to calibrate. **Straighten** sets your current hold as straight ahead
if you hold it slightly crooked. Tilt needs HTTPS (the GitHub Pages link works)
and sensor support; if it's unavailable the joystick does everything.

### December 2026 refresh

- Tilt steering rebuilt as a steering wheel (see `motion-controls.js`). The old
  version read throttle from forward/back tilt, used a roll formula that blew up
  when the device was held upright, and calibrated to whatever angle the first
  reading happened to be.
- Floating joystick, sharper rendering on Retina screens, and a barrel that no
  longer covers the target on phones.
- New enemy: **mortar trucks** hang back and lob shells. A red ring marks the
  landing spot; if it's aimed at you, an INCOMING warning counts down. Keep moving.
  They appear from Armor Push onward.
- **Kill streaks:** chain kills within ~4 seconds for x2–x4 points. Score is now
  points (jeep 100, tank 150, mortar 175, boss 1000); campaign progress still
  counts kills, so encounter length and balance are unchanged.
- Hit markers, floating score popups, screen shake, a red damage vignette and a
  low-health pulse.

## Tests

Use Node 20 or newer. `npm install` installs development dependencies only.
`npm test` runs the focused controller and campaign tests. After installing the
Playwright Chromium browser (`npx playwright install chromium`), run
`npm run test:browser` for desktop/tablet/phone, weapons and campaign checks.

To use an installed Chrome instead, set `CHROME_PATH` to its executable. If
Playwright is provided by another runtime, set `PLAYWRIGHT_MODULE` to its module
path. Browser screenshots are saved under ignored `test-results/`.

## Publish on GitHub Pages

1. Create a new GitHub repository.
2. Upload `index.html`, `tank-game.html`, `theaters.js` and `motion-controls.js` together.
3. In GitHub, open `Settings` -> `Pages`.
4. Set the source to deploy from the main branch root.

GitHub Pages will serve `index.html` automatically.

The ZIP already in this repository is the historical May 2026 export; it does
not contain this repair. The HTML and JavaScript files above are the current app.
