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

## Deploy

The site is hosted on GitHub Pages from this repo, at its own subdomain of
ninagetsbored.com: `billionaires.ninagetsbored.com`. The blog (`ngb-v2`) stays at
the main address and neither repo knows about the other. A subdomain costs
nothing extra; it is one more DNS record on a domain you already own.

After the one-time setup below, every push to `main` runs the tests and
publishes (`.github/workflows/deploy-pages.yml`). To publish by hand: Actions →
Deploy to GitHub Pages → Run workflow.

### One-time setup

1. **Turn Pages on.** In this repo: Settings → Pages → Build and deployment →
   Source → **GitHub Actions**. Do this before merging to `main`, or the first
   deploy fails; if it did, re-run it from the Actions tab.
2. **Verify the domain**, once for all sites. In your *account* settings (not the
   repo's): Pages → Add a domain → `ninagetsbored.com`, then add the TXT record
   it shows you. This stops anyone else from claiming your subdomains on GitHub
   Pages.
3. **Set the address.** Back in this repo: Settings → Pages → Custom domain →
   `billionaires.ninagetsbored.com` → Save. Do this before step 4, so the
   subdomain never points at GitHub unclaimed.
4. **Add the DNS record**, wherever ninagetsbored.com's DNS is managed:

   | Type | Name | Value |
   |---|---|---|
   | CNAME | `billionaires` | `anacapamu.github.io` |

   The value is the account's address, without the repo name. Leave the records
   the blog uses alone.
5. **Turn on HTTPS.** When the DNS check on the Pages screen passes (minutes,
   sometimes up to a day), tick **Enforce HTTPS**.

To use another name, change it in steps 3 and 4. Nothing in the code depends on
the address: every path in the page is relative.

There is no `CNAME` file here, unlike in `chinese-games`. That repo publishes
from a branch, where the file sets the address. GitHub ignores it for sites
published by a workflow, so here the setting in step 3 is what counts.

### The next random site

Give it its own repo and repeat steps 1, 3, 4 and 5 with a new subdomain. For a
static site, copy `deploy-pages.yml` and change the files it stages and the test
command. Add one DNS record per site and avoid a wildcard (`*`) record: GitHub
warns that it leaves unused names open to takeover, even on a verified domain.

If you retire a site, delete its DNS record too.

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
| `styles.css` | tokens, layout, light/dark themes |
| `zodiac.js` | zodiac arithmetic, DOM-free so it can be unit-tested |
| `app.js` | form handling, the result panel, the SVG bar chart |
| `data/billionaires.json` | generated: per-person records and per-animal totals |
| `data/new-year-dates.js` | generated: Chinese New Year dates, 1900–2050 |
| `scripts/build_data.py` | the generator |
| `raw/billionaires.csv` | the source CSV |
| `test/zodiac.test.mjs` | unit tests |
