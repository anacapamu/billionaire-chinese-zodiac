import {
  ANIMALS,
  GLYPH_BY_NAME,
  FIRST_YEAR,
  LAST_YEAR,
  animalForZodiacYear,
  compareToNewYear,
  newYearOf,
  zodiacYearFor,
} from "./zodiac.js";

/* ------------------------------------------------------------------ *
 * Formatting
 * ------------------------------------------------------------------ */

const nf = new Intl.NumberFormat("en-US");
const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

function formatParts({ year, month, day }) {
  return dateFmt.format(new Date(Date.UTC(year, month - 1, day)));
}

function formatWorth(billions) {
  return billions >= 100 ? `$${Math.round(billions)}B` : `$${billions.toFixed(1)}B`;
}

/** Day before a given Y/M/D, in plain UTC arithmetic. */
function dayBefore({ year, month, day }) {
  const d = new Date(Date.UTC(year, month - 1, day));
  d.setUTCDate(d.getUTCDate() - 1);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/* ------------------------------------------------------------------ *
 * State
 * ------------------------------------------------------------------ */

const els = {
  form: document.getElementById("finder"),
  input: document.getElementById("birthday"),
  error: document.getElementById("finder-error"),
  result: document.getElementById("result"),
  glyph: document.getElementById("result-glyph"),
  animal: document.getElementById("result-animal"),
  zodiacYear: document.getElementById("result-zodiac-year"),
  tallyFigure: document.getElementById("tally-figure"),
  tallyCaption: document.getElementById("tally-caption"),
  tallyContext: document.getElementById("tally-context"),
  peersList: document.getElementById("peers-list"),
  chart: document.getElementById("chart"),
  chartSub: document.getElementById("chart-sub"),
  tableToggle: document.getElementById("table-toggle"),
  table: document.getElementById("chart-table"),
  tableBody: document.getElementById("chart-table-body"),
};

let dataset = null;        // { meta, counts, people }
let activeAnimal = null;   // the visitor's animal name, once known

/* ------------------------------------------------------------------ *
 * Chart
 * ------------------------------------------------------------------ */

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

/** A bar with a 4px rounded data-end and a square baseline end. */
function barPath(x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w, h / 2));
  return [
    `M${x} ${y}`,
    `H${x + w - rad}`,
    `A${rad} ${rad} 0 0 1 ${x + w} ${y + rad}`,
    `V${y + h - rad}`,
    `A${rad} ${rad} 0 0 1 ${x + w - rad} ${y + h}`,
    `H${x}`,
    "Z",
  ].join(" ");
}

let tooltip = null;

function ensureTooltip() {
  if (tooltip) return tooltip;
  tooltip = document.createElement("div");
  tooltip.className = "tooltip";
  tooltip.setAttribute("role", "presentation");
  els.chart.appendChild(tooltip);
  return tooltip;
}

function showTooltip(x, y, name, count, share) {
  const tip = ensureTooltip();
  tip.innerHTML =
    `<div class="tooltip__name"></div><div class="tooltip__value"></div>`;
  tip.querySelector(".tooltip__name").textContent =
    `${GLYPH_BY_NAME.get(name)} ${name}`;
  tip.querySelector(".tooltip__value").textContent =
    `${nf.format(count)} billionaires · ${share}% of the list`;

  // Position first, then clamp: the tooltip is centred on the bar tip, which
  // for the longest bars would otherwise hang off the edge of the chart.
  tip.style.left = "0px";
  tip.style.top = `${y}px`;
  tip.dataset.visible = "true";

  const half = tip.offsetWidth / 2;
  const limit = els.chart.clientWidth;
  tip.style.left = `${Math.max(half, Math.min(x, limit - half))}px`;
}

function hideTooltip() {
  if (tooltip) tooltip.dataset.visible = "false";
}

function renderChart() {
  if (!dataset) return;

  const counts = dataset.counts;
  const total = dataset.meta.total;
  const max = Math.max(...Object.values(counts));
  const average = total / ANIMALS.length;

  const width = Math.max(260, Math.round(els.chart.clientWidth) || 640);
  const narrow = width < 460;

  els.chart.classList.toggle("chart--narrow", narrow);

  const rowH = narrow ? 30 : 34;
  const barH = narrow ? 18 : 20;          // capped well under 24px
  const padTop = 28;                      // room for the reference-line label
  const barX = narrow ? 84 : 110;
  // Room at the right for the value, plus the "YOU" tag on the active row.
  const rightReserve = (narrow ? 42 : 50) + (activeAnimal ? (narrow ? 34 : 40) : 0);
  const barMax = Math.max(40, width - barX - rightReserve);
  const height = padTop + ANIMALS.length * rowH + 6;

  const svg = svgEl("svg", {
    width, height,
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label":
      `Bar chart of ${nf.format(total)} billionaires by Chinese zodiac animal. ` +
      ANIMALS.map((a) => `${a.name} ${counts[a.name]}`).join(", ") + ".",
  });

  // Reference line: where an even 1-in-12 split would land.
  const avgX = barX + (average / max) * barMax;
  svg.appendChild(svgEl("line", {
    x1: avgX, x2: avgX, y1: padTop - 10, y2: padTop + ANIMALS.length * rowH - 4,
    stroke: "var(--border)", "stroke-width": 1,
  }));
  svg.appendChild(svgEl("text", {
    x: avgX, y: padTop - 18, "text-anchor": "middle", class: "ref-label",
  })).textContent = `even split · ${Math.round(average)}`;

  ANIMALS.forEach((animal, i) => {
    const count = counts[animal.name];
    const isActive = animal.name === activeAnimal;
    const share = ((count / total) * 100).toFixed(1);
    const y = padTop + i * rowH;
    const barY = y + (rowH - barH) / 2;
    const w = (count / max) * barMax;

    const row = svgEl("g", { class: "bar-row" });

    row.appendChild(svgEl("text", {
      x: 0, y: y + rowH / 2, "dominant-baseline": "central",
      class: "bar-label" + (isActive ? " bar-label--active" : ""),
    })).textContent = `${animal.glyph} ${animal.name}`;

    row.appendChild(svgEl("path", {
      d: barPath(barX, barY, w, barH, 4),
      class: "bar-fill" + (isActive ? " bar-fill--active" : ""),
    }));

    row.appendChild(svgEl("text", {
      x: barX + w + 10, y: y + rowH / 2, "dominant-baseline": "central",
      class: "bar-value" + (isActive ? " bar-value--active" : ""),
    })).textContent = nf.format(count);

    if (isActive) {
      row.appendChild(svgEl("text", {
        x: barX + w + 10 + (narrow ? 32 : 36), y: y + rowH / 2,
        "dominant-baseline": "central", class: "bar-you",
      })).textContent = "YOU";
    }

    // Hit target spans the whole row, so it is far bigger than the bar itself.
    const hit = svgEl("rect", {
      x: 0, y, width, height: rowH, class: "bar-hit",
    });
    hit.addEventListener("pointerenter", () => {
      showTooltip(barX + w, barY - 6, animal.name, count, share);
    });
    hit.addEventListener("pointerleave", hideTooltip);
    row.appendChild(hit);

    svg.appendChild(row);
  });

  const existing = els.chart.querySelector("svg");
  if (existing) existing.remove();
  els.chart.insertBefore(svg, els.chart.firstChild);
  hideTooltip();
}

function renderTable() {
  if (!dataset) return;
  const total = dataset.meta.total;
  els.tableBody.replaceChildren(
    ...ANIMALS.map((animal) => {
      const count = dataset.counts[animal.name];
      const tr = document.createElement("tr");
      if (animal.name === activeAnimal) tr.dataset.active = "true";
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = `${animal.glyph} ${animal.name}`;
      const td1 = document.createElement("td");
      td1.textContent = nf.format(count);
      const td2 = document.createElement("td");
      td2.textContent = `${((count / total) * 100).toFixed(1)}%`;
      tr.append(th, td1, td2);
      return tr;
    })
  );
}

/* ------------------------------------------------------------------ *
 * Result
 * ------------------------------------------------------------------ */

function rankOf(animalName) {
  const ordered = [...ANIMALS]
    .map((a) => ({ name: a.name, count: dataset.counts[a.name] }))
    .sort((a, b) => b.count - a.count);
  return ordered.findIndex((a) => a.name === animalName) + 1;
}

function contextLine(animalName, count) {
  const total = dataset.meta.total;
  const average = total / ANIMALS.length;
  const share = ((count / total) * 100).toFixed(1);
  const rank = rankOf(animalName);
  const diff = count - average;

  let standing;
  if (rank === 1) {
    standing = "more than any other animal on the list";
  } else if (rank === ANIMALS.length) {
    standing = "fewer than any other animal on the list";
  } else if (Math.abs(diff) < 6) {
    standing = "almost exactly the share you would expect by chance";
  } else if (diff > 0) {
    standing = `${Math.round(diff)} more than an even split would give you`;
  } else {
    standing = `${Math.round(-diff)} fewer than an even split would give you`;
  }

  return `That is ${share}% of the list, ranking ${rank} of 12 — ${standing}.`;
}

function renderPeers(animalName) {
  const peers = dataset.people
    .filter((p) => p.animal === animalName)
    .slice(0, 5);

  els.peersList.replaceChildren(
    ...peers.map((p) => {
      const li = document.createElement("li");
      li.className = "peer";

      const name = document.createElement("span");
      name.className = "peer__name";
      name.textContent = p.name;

      const meta = document.createElement("span");
      meta.className = "peer__meta";
      meta.textContent = `${p.source} · born ${p.year}`;

      const worth = document.createElement("span");
      worth.className = "peer__worth";
      worth.textContent = formatWorth(p.worth);

      li.append(name, meta, worth);
      return li;
    })
  );
}

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
  els.result.hidden = true;
  activeAnimal = null;
  renderChart();
  renderTable();
}

function reveal(year, month, day) {
  const zodiacYear = zodiacYearFor(year, month, day);
  if (zodiacYear === null) return;

  const animal = animalForZodiacYear(zodiacYear);
  const start = newYearOf(zodiacYear);
  const nextStart = newYearOf(zodiacYear + 1);
  const count = dataset.counts[animal.name];

  activeAnimal = animal.name;

  els.error.hidden = true;
  els.glyph.textContent = animal.glyph;
  els.animal.textContent = animal.name;

  if (start && nextStart) {
    els.zodiacYear.textContent =
      `That zodiac year ran from ${formatParts(start)} to ${formatParts(dayBefore(nextStart))}.`;
  } else {
    els.zodiacYear.textContent = `Zodiac year ${zodiacYear}.`;
  }

  els.tallyFigure.textContent = nf.format(count);
  els.tallyCaption.textContent =
    `billionaire${count === 1 ? "" : "s"} share your sign`;
  els.tallyContext.textContent = contextLine(animal.name, count);

  renderPeers(animal.name);
  els.result.hidden = false;
  renderChart();
  renderTable();
}

/* ------------------------------------------------------------------ *
 * Input handling
 * ------------------------------------------------------------------ */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseBirthday(value) {
  const match = DATE_RE.exec(value);
  if (!match) return { error: "Please enter a date as year, month and day." };

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  // Round-trip through Date to reject things like 31 February.
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() + 1 !== month ||
      probe.getUTCDate() !== day) {
    return { error: "That date does not exist. Check the month and day." };
  }

  const today = new Date();
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (probe.getTime() > todayUTC) {
    return { error: "That birthday is in the future." };
  }

  // The first zodiac year we can place is the one starting at the first New
  // Year in the table, so dates before it have no animal here.
  const firstNewYear = newYearOf(FIRST_YEAR);
  if (year < FIRST_YEAR ||
      (year === FIRST_YEAR && compareToNewYear(month, day, firstNewYear) < 0)) {
    return { error: `Birthdays before ${formatParts(firstNewYear)} are outside this calendar.` };
  }
  if (year > LAST_YEAR) {
    return { error: `Birthdays after ${LAST_YEAR} are outside this calendar.` };
  }

  return { year, month, day };
}

function handleSubmit(event) {
  event.preventDefault();
  const parsed = parseBirthday(els.input.value.trim());
  if (parsed.error) {
    showError(parsed.error);
    return;
  }
  reveal(parsed.year, parsed.month, parsed.day);

  // Keep the birthday in the URL so a result can be linked to.
  const url = new URL(window.location.href);
  url.searchParams.set("b", els.input.value.trim());
  window.history.replaceState(null, "", url);

  els.result.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function setupTableToggle() {
  els.tableToggle.addEventListener("click", () => {
    const open = els.tableToggle.getAttribute("aria-expanded") === "true";
    els.tableToggle.setAttribute("aria-expanded", String(!open));
    els.table.hidden = open;
    els.tableToggle.textContent = open ? "Table view" : "Hide table";
  });
}

function setupResize() {
  if (typeof ResizeObserver === "undefined") {
    window.addEventListener("resize", renderChart);
    return;
  }
  let lastWidth = 0;
  const observer = new ResizeObserver(() => {
    const w = Math.round(els.chart.clientWidth);
    if (w && w !== lastWidth) {
      lastWidth = w;
      renderChart();
    }
  });
  observer.observe(els.chart);
}

async function init() {
  els.input.max = new Date().toISOString().slice(0, 10);

  try {
    const response = await fetch("data/billionaires.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    dataset = await response.json();
  } catch (err) {
    els.chart.innerHTML =
      `<p class="chart-caption">The billionaire data could not be loaded (${err.message}).
       If you opened this file directly, serve the folder over HTTP instead.</p>`;
    return;
  }

  const total = nf.format(dataset.meta.total);
  els.chartSub.textContent =
    `All ${total} billionaires with a known birth year, by the animal ruling the year they were born.`;

  renderChart();
  renderTable();
  setupTableToggle();
  setupResize();
  els.form.addEventListener("submit", handleSubmit);

  // A birthday in the URL renders its result straight away.
  const shared = new URL(window.location.href).searchParams.get("b");
  if (shared && DATE_RE.test(shared)) {
    els.input.value = shared;
    const parsed = parseBirthday(shared);
    if (!parsed.error) reveal(parsed.year, parsed.month, parsed.day);
  }
}

init();
