# AURELIA — Hotel Collection

A premium, glass-styled hotel booking website. Static HTML/CSS/JS — no build step,
no framework, no external assets. All imagery is generated locally as deterministic
SVG; all fonts are self-hosted.

Link: https://boss-defender.github.io/Hotel_Booking_Qwen4-35B

## Pages

| Page      | File          | What it does                                                                |
| --------- | ------------- | -------------------------------------------------------------------------- |
| Home      | `index.html`  | Hero + search widget, featured stays, destinations, experiences, press.    |
| Browse    | `hotels.html` | Filterable/sortable list of all 12 houses (URL params: `q`, `sort`, …).   |
| Detail    | `hotel.html`  | Gallery + lightbox, rooms, specs, rate calendar, reviews, nearby houses.  |
| Booking   | `booking.html`| Checkout flow with validation and a confirmation ticket.                  |

Deep links: `hotel.html?id=<hotel-id>` where id is one of
`maree tamu kaminoyama gildedquay selva darnaima fjelllys cieloalto casamarea
isladorada skogulv aurorahus`.

## Structure

```
assets/
  css/main.css     design system: tokens, glass surfaces, components, themes
  css/fonts.css    28 @font-face entries (self-hosted woff2)
  fonts/           Fraunces (display) + Inter (body) + JetBrains Mono
  img/             generated SVG artwork (hero, stays/, dest/, exp/, rooms/)
  js/ui.js         shared helpers: icons, toasts, theme, nav, date picker,
                   stepper, favourites, booking state (localStorage "aurelia.v1")
  js/layout.js     injects nav + footer chrome into every page
  js/data.js       12 hotels, 8 destinations, 8 experiences, room inventory
  js/home.js hotels.js hotel.js booking.js   page logic
tools/
  generate_art.py  seeded SVG artwork generator (rerun after edits)
  fetch_fonts.py   one-off font fetcher (fonts already committed)
```

## Themes

Dark "night" and light "day" are both first-class. The site follows
`prefers-color-scheme` by default; the nav toggle overrides it, and the choice
persists in localStorage. A `?theme=night|day` URL parameter forces a theme
(useful for screenshots). Text that sits over artwork always renders in light
ink regardless of theme (see the "text over artwork" block in `main.css`).

## Development

Serve any static server from this directory:

```
python3 -m http.server 8765
```

Then open `http://127.0.0.1:8765/`.

### Regenerating artwork

```
python3 tools/generate_art.py
```

The generator is deterministic (seeded); edit `tools/generate_art.py` and rerun
rather than hand-editing SVGs.

### Screenshot mode

Append `?shot` to any page URL: `ui.js` adds a `no-anim` class to `<html>` and
`main.css` forces reveals/animations to their finished state, so headless
captures land on the final render:

```
chrome --headless --window-size=1440,2400 --screenshot=out.png \
  "http://127.0.0.1:8765/index.html?shot"
```
