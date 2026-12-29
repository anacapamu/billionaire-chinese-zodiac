// Name search, kept free of the DOM so it can be unit-tested.

/** Lower case without accents, so "francoise" finds "Françoise". */
const fold = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const displayName = (person) => person.name.replace(" & family", "");

/**
 * People whose name has a word starting with each word of the query, in the
 * order of `people` (richest first).
 */
export function findPeople(people, query, limit = 5) {
  const words = fold(query).split(/[\s-]+/).filter(Boolean);
  if (!words.length) return [];
  const found = [];
  for (const person of people) {
    const parts = fold(displayName(person)).split(/[\s-]+/);
    if (words.every((word) => parts.some((part) => part.startsWith(word)))) {
      found.push(person);
      if (found.length === limit) break;
    }
  }
  return found;
}
