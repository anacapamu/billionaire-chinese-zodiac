# billionaire-chinese-zodiac

Find out how many billionaires share your Chinese zodiac animal.

Enter a birthday and a red envelope opens on your animal, how many billionaires
share it and the three richest. Below it, stacks of coins compare all twelve
animals; tap one to look at it. The data is the 2,564 people on the Forbes 2023
list with a known birth year.

## Run it

The site is static, but it uses ES modules and `fetch`, so it needs to be served
over HTTP rather than opened as a `file://` path:

```sh
npm start          # or: python3 -m http.server 8000
```

Then open <http://localhost:8000>.

A birthday can be linked to directly: `?b=1964-01-12`.

## Deploy

The site is hosted on GitHub Pages as a path on the main domain:
`ninagetsbored.com/billionaire-chinese-zodiac/`. The path is the repo's name, so
renaming the repo (say, to `billionaires`) changes the address. Nothing in the
code depends on it: every path in the page is relative.

Every push to `main` runs the tests and publishes
(`.github/workflows/deploy-pages.yml`). To publish by hand: Actions → Deploy to
GitHub Pages → Run workflow.

### Once, for all sites

GitHub lets one repo per account, named `<account>.github.io`, share its custom
domain with every other repo's Pages site. Making the blog that repo is what puts
each side project at `ninagetsbored.com/<repo-name>/`, with no new DNS records.

1. In `ngb-v2`: Settings → General → Repository name → `anacapamu.github.io`.
2. In the same repo: Settings → Pages. Check that Custom domain is still
   `ninagetsbored.com` (enter it again if not) and that Source is still GitHub
   Actions.
3. Actions → re-run the latest deploy, then check that ninagetsbored.com loads.
   To undo all of this, rename the repo back.

`chinese-games` has its own custom domain, so it is not affected.

### For this site, and each new one

1. Settings → Pages → Build and deployment → Source → **GitHub Actions**. Do this
   before merging to `main`, or the first deploy fails; if it did, re-run it.
2. Leave **Custom domain** empty. That is what makes the site use the shared one.
3. Merge to `main`.

For a new static site, copy `deploy-pages.yml` and change the files it stages and
the test command. Use relative paths in the page (`app.js`, not `/app.js`), and
do not name the repo after a blog folder such as `Lists` or `Museum`.

### Linking from the blog

The blog loads its own links without leaving the page, which would open a side
project inside the blog's layout. Turn that off for the link, using HTML in the
Markdown:

```html
<a href="https://ninagetsbored.com/billionaire-chinese-zodiac/" data-router-ignore>Billionaire zodiac</a>
```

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
| `styles.css` | colours and layout |
| `zodiac.js` | zodiac arithmetic, DOM-free so it can be unit-tested |
| `app.js` | the birthday form, the envelope and the coin stacks |
| `animals/` | zodiac pictures, copied from `chinese-games/shared/animals/flat` |
| `data/billionaires.json` | generated: per-person records and per-animal totals |
| `data/new-year-dates.js` | generated: Chinese New Year dates, 1900–2050 |
| `scripts/build_data.py` | the generator |
| `raw/billionaires.csv` | the source CSV |
| `test/zodiac.test.mjs` | unit tests |
