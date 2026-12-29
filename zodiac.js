// Chinese zodiac arithmetic, kept free of the DOM so it can be unit-tested.
import { NEW_YEAR_DATES, FIRST_YEAR, LAST_YEAR } from "./data/new-year-dates.js";

export { FIRST_YEAR, LAST_YEAR };

// 1900 was a year of the Rat, so (year - 4) % 12 indexes this list.
export const ANIMALS = [
  { name: "Rat", plural: "Rats", han: "鼠" },
  { name: "Ox", plural: "Oxen", han: "牛" },
  { name: "Tiger", plural: "Tigers", han: "虎" },
  { name: "Rabbit", plural: "Rabbits", han: "兔" },
  { name: "Dragon", plural: "Dragons", han: "龙" },
  { name: "Snake", plural: "Snakes", han: "蛇" },
  { name: "Horse", plural: "Horses", han: "马" },
  { name: "Goat", plural: "Goats", han: "羊" },
  { name: "Monkey", plural: "Monkeys", han: "猴" },
  { name: "Rooster", plural: "Roosters", han: "鸡" },
  { name: "Dog", plural: "Dogs", han: "狗" },
  { name: "Pig", plural: "Pigs", han: "猪" },
];

/** Gregorian date of Chinese New Year for a year in the table's range. */
export function newYearOf(year) {
  const entry = NEW_YEAR_DATES[year - FIRST_YEAR];
  if (!entry) return null;
  const [month, day] = entry.split("-").map(Number);
  return { year, month, day };
}

export function compareToNewYear(month, day, newYear) {
  if (month !== newYear.month) return month - newYear.month;
  return day - newYear.day;
}

/**
 * The zodiac year a birthday falls in. A zodiac year starts at Chinese New
 * Year, so a January or February birthday can belong to the previous one.
 */
export function zodiacYearFor(year, month, day) {
  const newYear = newYearOf(year);
  if (!newYear) return null;
  return compareToNewYear(month, day, newYear) < 0 ? year - 1 : year;
}

export function animalForZodiacYear(zodiacYear) {
  return ANIMALS[(((zodiacYear - 4) % 12) + 12) % 12];
}
