/**
 * Unit tests for the zodiac arithmetic and the built dataset.
 * Run with: node --test test/
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  ANIMALS,
  FIRST_YEAR,
  LAST_YEAR,
  animalForZodiacYear,
  newYearOf,
  zodiacYearFor,
} from "../zodiac.js";

const animalFor = (y, m, d) => animalForZodiacYear(zodiacYearFor(y, m, d)).name;

test("the animal cycle is the traditional order of twelve", () => {
  assert.equal(ANIMALS.length, 12);
  assert.deepEqual(
    ANIMALS.map((a) => a.name),
    ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake",
     "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"]
  );
});

test("known zodiac years map to their animal", () => {
  for (const [year, expected] of [
    [1900, "Rat"], [1949, "Ox"], [1955, "Goat"], [1971, "Pig"],
    [1984, "Rat"], [2000, "Dragon"], [2023, "Rabbit"], [2026, "Horse"],
  ]) {
    assert.equal(animalForZodiacYear(year).name, expected, `year ${year}`);
  }
});

test("Chinese New Year dates match published values", () => {
  for (const [year, month, day] of [
    [1900, 1, 31], [1949, 1, 29], [1971, 1, 27], [1984, 2, 2],
    [2000, 2, 5], [2023, 1, 22], [2026, 2, 17],
  ]) {
    assert.deepEqual(newYearOf(year), { year, month, day });
  }
});

test("birthdays after the New Year take that year's animal", () => {
  assert.equal(animalFor(1971, 6, 28), "Pig");    // Elon Musk
  assert.equal(animalFor(1955, 10, 28), "Goat");  // Bill Gates
  assert.equal(animalFor(1930, 8, 30), "Horse");  // Warren Buffett
  assert.equal(animalFor(1984, 5, 14), "Rat");    // Mark Zuckerberg
});

test("birthdays before the New Year fall back to the previous animal", () => {
  // Jeff Bezos, 12 January 1964: New Year 1964 is 13 February, so he is a
  // Rabbit (1963), not a Dragon.
  assert.equal(animalFor(1964, 1, 12), "Rabbit");
  assert.equal(animalFor(2000, 2, 1), "Rabbit");  // New Year 2000 is 5 February
  assert.equal(animalFor(2023, 1, 21), "Tiger");  // New Year 2023 is 22 January
});

test("the New Year day itself starts the new animal", () => {
  assert.equal(animalFor(2023, 1, 22), "Rabbit");
  assert.equal(animalFor(2023, 1, 21), "Tiger");
  assert.equal(animalFor(2000, 2, 5), "Dragon");
  assert.equal(animalFor(2000, 2, 4), "Rabbit");
});

test("every year in the table yields a New Year date and an animal", () => {
  for (let y = FIRST_YEAR; y <= LAST_YEAR; y++) {
    const ny = newYearOf(y);
    assert.ok(ny, `no New Year date for ${y}`);
    assert.ok(ny.month === 1 || ny.month === 2, `New Year ${y} outside Jan/Feb`);
    assert.ok(ANIMALS.includes(animalForZodiacYear(y)));
  }
  assert.equal(newYearOf(LAST_YEAR + 1), null);
});

test("the cycle repeats every twelve years", () => {
  for (let y = FIRST_YEAR; y <= LAST_YEAR - 12; y++) {
    assert.equal(animalForZodiacYear(y).name, animalForZodiacYear(y + 12).name);
  }
});

test("the built dataset is internally consistent", () => {
  const data = JSON.parse(
    readFileSync(new URL("../data/billionaires.json", import.meta.url), "utf8")
  );

  assert.equal(data.people.length, data.meta.total);
  assert.equal(data.meta.exactDates + data.meta.yearOnlyDates, data.meta.total);

  const summed = Object.values(data.counts).reduce((a, b) => a + b, 0);
  assert.equal(summed, data.meta.total, "per-animal counts must sum to the total");

  assert.deepEqual(
    Object.keys(data.counts).sort(),
    ANIMALS.map((a) => a.name).sort()
  );

  for (const person of data.people) {
    assert.ok(person.name, "every person has a name");
    assert.ok(person.year >= FIRST_YEAR && person.year <= LAST_YEAR, person.name);
    assert.ok(ANIMALS.some((a) => a.name === person.animal), person.name);
    // A year-only record must sit on its birth year's animal; a dated one is
    // free to fall back a year at the New Year boundary.
    if (person.precision === "year") {
      assert.equal(person.animal, animalForZodiacYear(person.year).name, person.name);
    } else {
      const own = animalForZodiacYear(person.year).name;
      const prev = animalForZodiacYear(person.year - 1).name;
      assert.ok([own, prev].includes(person.animal), person.name);
    }
  }

  // The list is sorted richest first, which the peer list relies on.
  for (let i = 1; i < data.people.length; i++) {
    assert.ok(data.people[i - 1].worth >= data.people[i].worth, `unsorted at ${i}`);
  }
});

test("spot-checks land on the right person and animal", () => {
  const data = JSON.parse(
    readFileSync(new URL("../data/billionaires.json", import.meta.url), "utf8")
  );
  const byName = new Map(data.people.map((p) => [p.name, p]));
  for (const [name, animal] of [
    ["Elon Musk", "Pig"],
    ["Jeff Bezos", "Rabbit"],
    ["Bill Gates", "Goat"],
    ["Larry Ellison", "Monkey"],
    ["Mark Zuckerberg", "Rat"],
  ]) {
    assert.equal(byName.get(name)?.animal, animal, name);
  }
});
