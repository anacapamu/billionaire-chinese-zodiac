import {
  ANIMALS,
  FIRST_YEAR,
  LAST_YEAR,
  animalForZodiacYear,
  compareToNewYear,
  newYearOf,
  zodiacYearFor,
} from "./zodiac.js";

const COIN = 10;             // billionaires per coin
const COIN_HEIGHT = 14;      // px, matches .coin in styles.css

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat("en-US");

let dataset = null;          // { meta, counts, people }
let mine = null;             // the visitor's animal name, once known

const picture = (name, mood = "") => `animals/${name.toLowerCase()}${mood}.svg`;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/* ---------- About the numbers ---------- */

function renderAbout({ total, asOf, excludedNoBirthYear, yearOnlyDates }) {
  $("total").textContent = nf.format(total);
  $("as-of").textContent = new Date(`${asOf}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "long", year: "numeric", timeZone: "UTC",
  });
  $("unknown").textContent = nf.format(excludedNoBirthYear);
  $("guesses").textContent = nf.format(yearOnlyDates);
}

/* ---------- Coin stacks ---------- */

function coins(count) {
  const stack = el("span", "stack__coins");
  for (let left = count; left > 0; left -= COIN) {
    const coin = el("i", "coin");
    // The top coin is cut to size, so heights stay true to the numbers.
    if (left < COIN) coin.style.height = `${(left / COIN) * COIN_HEIGHT}px`;
    stack.append(coin);
  }
  return stack;
}

function renderChart() {
  $("chart").replaceChildren(...ANIMALS.map(({ name }) => {
    const count = dataset.counts[name];
    const button = el("button", "stack");
    button.type = "button";
    button.dataset.animal = name;
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-label", `${name}: ${count} billionaires`);
    const head = el("img", "stack__head");
    head.src = `${picture(name)}#svgView(viewBox(0,-44,200,215))`;
    head.alt = "";
    button.append(
      el("span", "stack__value", nf.format(count)), coins(count), head, el("span", "stack__you"),
    );
    button.addEventListener("click", () => show(name));
    return button;
  }));
}

/* ---------- Red envelope ---------- */

function show(name) {
  const animal = ANIMALS.find((a) => a.name === name);
  const isMine = name === mine;

  $("han").textContent = animal.han;
  const portrait = $("portrait");
  portrait.src = picture(name, "-yay");
  portrait.classList.remove("pop");
  void portrait.offsetWidth;   // restart the animation
  portrait.classList.add("pop");

  $("you").textContent = isMine ? `You’re ${name === "Ox" ? "an" : "a"} ${name}!` : "";
  $("count").textContent = nf.format(dataset.counts[name]);
  $("label").textContent = `billionaires are ${animal.plural}${isMine ? " too" : ""}`;
  $("richest").replaceChildren(
    // people is sorted richest first
    ...dataset.people.filter((p) => p.animal === name).slice(0, 3).map((p) => {
      const li = el("li");
      li.append(el("span", "", p.name.replace(" & family", "")), el("span", "", `$${Math.round(p.worth)}B`));
      return li;
    }),
  );

  $("ask").hidden = true;
  $("answer").hidden = false;

  for (const stack of $("chart").children) {
    stack.setAttribute("aria-pressed", String(stack.dataset.animal === name));
    stack.querySelector(".stack__you").textContent = stack.dataset.animal === mine ? "You" : "";
  }
}

/* ---------- Birthday ---------- */

function parseBirthday(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return { error: "Pick your birthday first." };
  const [year, month, day] = match.slice(1).map(Number);

  // Round-trip through Date to reject things like 31 February.
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCMonth() + 1 !== month || probe.getUTCDate() !== day) {
    return { error: "That date does not exist." };
  }
  const now = new Date();
  if (probe.getTime() > Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) {
    return { error: "That’s in the future!" };
  }
  if (year < FIRST_YEAR || year > LAST_YEAR ||
      (year === FIRST_YEAR && compareToNewYear(month, day, newYearOf(FIRST_YEAR)) < 0)) {
    return { error: "Try a date after 30 January 1900." };
  }
  return { year, month, day };
}

function open(value) {
  const { error, year, month, day } = parseBirthday(value);
  $("error").hidden = !error;
  $("error").textContent = error ?? "";
  if (error) return false;
  mine = animalForZodiacYear(zodiacYearFor(year, month, day)).name;
  show(mine);
  return true;
}

function handleSubmit(event) {
  event.preventDefault();
  const value = $("birthday").value;
  if (!open(value)) return;
  // Keep the birthday in the URL so a result can be linked to.
  const url = new URL(window.location.href);
  url.searchParams.set("b", value);
  window.history.replaceState(null, "", url);
  window.scrollTo({ top: 0 });
}

async function init() {
  $("info-open").addEventListener("click", () => $("info").showModal());
  $("finder").addEventListener("submit", (event) => {
    event.preventDefault();
    if (dataset) handleSubmit(event);
  });

  try {
    const response = await fetch("data/billionaires.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    dataset = await response.json();
  } catch {
    $("chart").replaceChildren(el("p", "load-error", "Couldn’t load the data. Try refreshing."));
    return;
  }

  renderAbout(dataset.meta);
  renderChart();

  const shared = new URL(window.location.href).searchParams.get("b");
  if (shared) {
    $("birthday").value = shared;
    open(shared);
  }
}

init();
