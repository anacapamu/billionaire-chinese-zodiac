import {
  ANIMALS,
  FIRST_YEAR,
  LAST_YEAR,
  animalForZodiacYear,
  compareToNewYear,
  newYearOf,
  zodiacYearFor,
} from "./zodiac.js";
import { displayName, findPeople } from "./search.js";

const COIN = 10;             // billionaires per coin
const COIN_HEIGHT = 14;      // px, matches .coin in styles.css

const $ = (id) => document.getElementById(id);
const nf = new Intl.NumberFormat("en-US");

let dataset = null;          // { meta, counts, people }
let mine = null;             // the visitor's animal name, once known
let person = null;           // the billionaire last looked up
let comparing = false;       // asked for a birthday to compare with `person`

const picture = (name, mood = "") => `animals/${name.toLowerCase()}${mood}.svg`;
const headOf = (name) => `${picture(name)}#svgView(viewBox(0,-44,200,215))`;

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
    head.src = headOf(name);
    head.alt = "";
    button.append(
      el("span", "stack__value", nf.format(count)), coins(count), head, el("span", "stack__you"),
    );
    button.addEventListener("click", () => showAnimal(name));
    return button;
  }));
}

/* ---------- Red envelope ---------- */

const article = (name) => (/^[AO]/.test(name) ? "an" : "a");
const billions = (worth) => `$${Math.round(worth)}B`;

/** Open the envelope on an animal, with the given facts beside it. */
function openEnvelope(name, ...facts) {
  $("han").textContent = ANIMALS.find((a) => a.name === name).han;
  const portrait = $("portrait");
  portrait.src = picture(name, "-yay");
  portrait.classList.remove("pop");
  void portrait.offsetWidth;   // restart the animation
  portrait.classList.add("pop");

  $("facts").replaceChildren(...facts);
  $("ask").hidden = true;
  $("answer").hidden = false;

  for (const stack of $("chart").children) {
    stack.setAttribute("aria-pressed", String(stack.dataset.animal === name));
    stack.querySelector(".stack__you").textContent = stack.dataset.animal === mine ? "You" : "";
  }
}

function closeEnvelope(question) {
  $("question").textContent = question;
  $("answer").hidden = true;
  $("ask").hidden = false;
  for (const stack of $("chart").children) stack.setAttribute("aria-pressed", "false");
}

// dataset.people is sorted richest first
const herdOf = (name) => dataset.people.filter((p) => p.animal === name);

function showAnimal(name) {
  const { plural } = ANIMALS.find((a) => a.name === name);
  const isMine = name === mine;
  const richest = el("ol", "richest");
  richest.setAttribute("aria-label", "The three richest");
  richest.append(...herdOf(name).slice(0, 3).map((p) => {
    const li = el("li");
    li.append(el("span", "", displayName(p)), el("span", "", billions(p.worth)));
    return li;
  }));
  openEnvelope(
    name,
    el("p", "answer__you", isMine ? `You’re ${article(name)} ${name}!` : ""),
    el("p", "answer__count", nf.format(dataset.counts[name])),
    el("p", "answer__label", `billionaires are ${plural}${isMine ? " too" : ""}`),
    richest,
  );
}

function showPerson(p) {
  person = p;
  const { plural } = ANIMALS.find((a) => a.name === p.animal);

  const tags = el("ul", "tags");
  tags.append(
    el("li", "", billions(p.worth)),
    el("li", "", `${p.precision === "year" ? "Born around" : "Born"} ${p.year}`),
  );
  const facts = [
    el("p", "answer__you", `${displayName(p)} is ${article(p.animal)}`),
    el("p", "answer__animal", p.animal),
    tags,
  ];
  if (mine === null) {
    const compare = el("button", "compare", "Same as you?");
    compare.type = "button";
    compare.addEventListener("click", () => {
      showTab("birthday");
      comparing = true;
      closeEnvelope(`Are you ${article(p.animal)} ${p.animal} too?`);
      window.scrollTo({ top: 0 });
      $("birthday").focus();
    });
    facts.push(compare);
  } else if (mine === p.animal) {
    tags.append(el("li", "match", "Same as you!"));
  } else {
    tags.append(el("li", "", `You’re ${article(mine)} ${mine}`));
  }

  const herd = el("ul", "herd");
  herd.append(...herdOf(p.animal).filter((other) => other !== p).slice(0, 3).map((other) => {
    const li = el("li");
    const button = el("button", "", displayName(other));
    button.type = "button";
    button.addEventListener("click", () => showPerson(other));
    li.append(button);
    return li;
  }));
  facts.push(el("p", "herd__title", `More ${plural}`), herd);

  openEnvelope(p.animal, ...facts);
}

/* ---------- Tabs ---------- */

function showTab(tab) {
  const isPerson = tab === "person";
  comparing = false;
  $("tab-person").setAttribute("aria-pressed", String(isPerson));
  $("tab-birthday").setAttribute("aria-pressed", String(!isPerson));
  $("search").hidden = !isPerson;
  $("finder").hidden = isPerson;
}

function chooseTab(tab) {
  showTab(tab);
  if (tab === "person") {
    if (person) showPerson(person);
    else closeEnvelope("Which animal is your favorite billionaire?");
    $("name").focus();
  } else if (mine) {
    showAnimal(mine);
  } else {
    closeEnvelope("Which billionaires share your zodiac?");
  }
}

/* ---------- Name search ---------- */

let matches = [];
let highlighted = 0;

function highlight(index) {
  highlighted = index;
  [...$("matches").children].forEach((row, i) => row.setAttribute("aria-selected", String(i === index)));
  $("name").setAttribute("aria-activedescendant", `match-${index}`);
}

function closeMatches() {
  matches = [];
  $("matches").hidden = true;
  $("no-match").hidden = true;
  $("name").setAttribute("aria-expanded", "false");
  $("name").removeAttribute("aria-activedescendant");
}

function choose(p) {
  closeMatches();
  $("name").value = "";
  $("name").blur();   // puts the phone keyboard away
  showPerson(p);
}

function renderMatches() {
  const query = $("name").value.trim();
  closeMatches();
  if (!query || !dataset) return;

  matches = findPeople(dataset.people, query);
  if (!matches.length) {
    $("no-match").textContent = "No match. Try a last name.";
    $("no-match").hidden = false;
    return;
  }
  $("matches").replaceChildren(...matches.map((p, i) => {
    const row = el("div", "match-row");
    row.id = `match-${i}`;
    row.setAttribute("role", "option");
    const head = el("img");
    head.src = headOf(p.animal);
    head.alt = "";
    const text = el("span");
    text.append(el("b", "", displayName(p)), el("small", "", p.source));
    row.append(head, text, el("i", "", p.animal));
    row.addEventListener("mousedown", (event) => event.preventDefault());   // keep focus until the click
    row.addEventListener("click", () => choose(p));
    return row;
  }));
  $("matches").hidden = false;
  $("name").setAttribute("aria-expanded", "true");
  highlight(0);
}

function handleSearchKey(event) {
  if (event.key === "Escape") closeMatches();
  if (!matches.length) return;
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step) {
    event.preventDefault();
    highlight((highlighted + step + matches.length) % matches.length);
  } else if (event.key === "Enter") {
    choose(matches[highlighted]);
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
  if (comparing) {
    showTab("person");
    showPerson(person);
  } else {
    showAnimal(mine);
  }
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
  $("tab-birthday").addEventListener("click", () => chooseTab("birthday"));
  $("tab-person").addEventListener("click", () => chooseTab("person"));
  $("name").addEventListener("input", renderMatches);
  $("name").addEventListener("keydown", handleSearchKey);
  $("name").addEventListener("blur", closeMatches);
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
