# billionaire-chinese-zodiac

Find out how many billionaires share your Chinese zodiac animal.

Enter a birthday, get the animal, and see it against all 2,564 billionaires on
the Forbes 2023 list who have a known birth year — as a headline count, the
richest people who share your sign, and a bar chart of the whole cycle.

## Run it

The site is static, but it uses ES modules and `fetch`, so it needs to be served
over HTTP rather than opened as a `file://` path:

```sh
npm start          # or: python3 -m http.server 8000
```

Then open <http://localhost:8000>.

A birthday can be linked to directly: `?b=1964-01-12`.

## Publish

`.github/workflows/deploy-pages.yml` runs the tests and then publishes the site
to GitHub Pages on every push to `main`, and can be run by hand from the Actions
tab. It stages only the files the browser needs — the source CSV, the build
script and the tests stay in the repo and off the published site.

It needs one setting before the first run: **Settings → Pages → Build and
deployment → Source → GitHub Actions**. Without it the deploy step fails with a
"Pages site not found" error.

Every path in the page is relative, so it works from a project page
(`https://<user>.github.io/billionaire-chinese-zodiac/`) with no base-path
configuration.

## Test

```sh
npm test           # node --test 'test/*.test.mjs'
```

The tests cover the zodiac arithmetic (including the New Year boundary cases)
and check the built dataset for internal consistency.

## The one thing that is easy to get wrong

A Chinese zodiac year does **not** start on 1 January. It starts at Chinese New
Year, which drifts between 21 January and 21 February. So a birthday in January
or early February belongs to the *previous* animal.

Jeff Bezos, born 12 January 1964, is the standard example: New Year 1964 fell on
13 February, so he is a Rabbit, not a Dragon. Naive year-only calculators get
him wrong. This one places every exact date against the real New Year date for
that year.

## Rebuilding the data

`data/billionaires.json` and `data/new-year-dates.js` are generated. To rebuild
them from `raw/billionaires.csv`:

```sh
pip install lunardate
npm run build-data          # python3 scripts/build_data.py
```

See [`data/SOURCES.md`](data/SOURCES.md) for where the data comes from and the
two caveats that come with it — in particular the 375 placeholder birth dates
and how they are handled.

## Layout

| Path | What it is |
|---|---|
| `index.html` | the page |
| `styles.css` | tokens, layout, light/dark themes |
| `zodiac.js` | zodiac arithmetic, DOM-free so it can be unit-tested |
| `app.js` | form handling, the result panel, the SVG bar chart |
| `data/billionaires.json` | generated: per-person records and per-animal totals |
| `data/new-year-dates.js` | generated: Chinese New Year dates, 1900–2050 |
| `scripts/build_data.py` | the generator |
| `raw/billionaires.csv` | the source CSV |
| `test/zodiac.test.mjs` | unit tests |
