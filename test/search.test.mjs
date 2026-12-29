import test from "node:test";
import assert from "node:assert/strict";

import { displayName, findPeople } from "../search.js";

const people = [
  { name: "Jeff Bezos" },
  { name: "Francoise Bettencourt Meyers & family" },
  { name: "Mark Zuckerberg" },
  { name: "Klaus-Michael Kühne" },
  { name: "Mark Mateschitz" },
];
const names = (query, limit) => findPeople(people, query, limit).map(displayName);

test("matches the start of any word, keeping the order of the list", () => {
  assert.deepEqual(names("bez"), ["Jeff Bezos"]);
  assert.deepEqual(names("mark"), ["Mark Zuckerberg", "Mark Mateschitz"]);
  assert.deepEqual(names("ark"), []);
});

test("needs every word of the query, in any order", () => {
  assert.deepEqual(names("zuck mark"), ["Mark Zuckerberg"]);
  assert.deepEqual(names("jeff zuck"), []);
});

test("ignores case, accents and hyphens", () => {
  assert.deepEqual(names("KUHNE"), ["Klaus-Michael Kühne"]);
  assert.deepEqual(names("françoise"), ["Francoise Bettencourt Meyers"]);
  assert.deepEqual(names("klaus-michael"), ["Klaus-Michael Kühne"]);
});

test("an empty query finds nobody, and '& family' is not searchable", () => {
  assert.deepEqual(names("  "), []);
  assert.deepEqual(names("family"), []);
});

test("stops at the limit", () => assert.equal(names("m", 2).length, 2));
