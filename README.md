# billionaire-chinese-zodiac

Find out how many billionaires share your Chinese zodiac animal.

Enter a birthday and a red envelope opens on your animal, how many billionaires
share it and the three richest. Below it, stacks of coins compare all twelve
animals; tap one to look at it. You can also look up a billionaire by name, and
compare their animal with yours. The data is everyone on Forbes' real-time
list with a known birth year, as of the date shown behind the "i" button.

## Run it

The site is static, but it uses ES modules and `fetch`, so it needs to be served
over HTTP rather than opened as a `file://` path:

```sh
npm start          # or: python3 -m http.server 8000
```

Then open <http://localhost:8000>.

A birthday can be linked to directly: `?b=1964-01-12`.

## Deploy

The site is on GitHub Pages at
<https://anacapamu.github.io/billionaire-chinese-zodiac/>.

Every push to `main` runs the tests and publishes
(`.github/workflows/deploy-pages.yml`). To publish by hand: Actions → Deploy to
GitHub Pages → Run workflow.

One-time setup: Settings → Pages → Build and deployment → Source → **GitHub
Actions**. If a deploy ran before this was set, it failed; re-run it from the
Actions tab.

The path is the repo's name, so renaming the repo changes the address. Nothing in
the code depends on it: every path in the page is relative.

## Test

```sh
npm test           # node --test 'test/*.test.mjs'
```

The tests cover the zodiac arithmetic (including the New Year boundary cases)
and check the built dataset for internal consistency.

## The one thing that is easy to get wrong

A Chinese zodiac year does **not** start on 1 January. It starts at Chinese New
Year, which drifts between 21 January and 20 February. So a birthday in January
or early February belongs to the *previous* animal.

Jeff Bezos, born 12 January 1964, is the standard example: New Year 1964 fell on
13 February, so he is a Rabbit, not a Dragon. Naive year-only calculators get
him wrong. This one places every exact date against the real New Year date for
that year.

## Updating the data

```sh
pip install lunardate
python3 scripts/fetch_billionaires.py   # latest list into raw/billionaires.csv
npm run build-data                      # raw/ into data/
npm test
```

The tests name a few well-known people. If one fails, check whether that person
has left the list before assuming the data is broken.

See [`data/SOURCES.md`](data/SOURCES.md) for where the data comes from and its
caveats.

## Layout

| Path | What it is |
|---|---|
| `index.html` | the page |
| `styles.css` | colours and layout |
| `zodiac.js` | zodiac arithmetic, DOM-free so it can be unit-tested |
| `search.js` | name search, also DOM-free |
| `app.js` | the birthday form, the name search, the envelope and the coin stacks |
| `animals/` | zodiac pictures, copied from `chinese-games/shared/animals/flat` |
| `data/billionaires.json` | generated: per-person records and per-animal totals |
| `data/new-year-dates.js` | generated: Chinese New Year dates, 1900–2050 |
| `scripts/fetch_billionaires.py` | downloads the latest list |
| `scripts/build_data.py` | the generator |
| `raw/billionaires.csv` | the source CSV |
| `test/` | unit tests |
