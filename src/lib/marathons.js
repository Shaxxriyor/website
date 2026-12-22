// The Reading and Listening Marathons are no longer on the site. What students did in them stays
// in their history, which needs each day's title and number of questions (scores are checked
// against them). Listening: 26 questions on Days 1–12, 32 on Days 13–20.
export const LISTENING_QUESTIONS = [26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 26, 32, 32, 32, 32, 32, 32, 32, 32];
export const READING_QUESTIONS = 20;

/** Number of questions on a marathon day (null for an unknown day). */
export function marathonTotal(skill, day) {
  if (skill === 'reading') return READING_QUESTIONS;
  return LISTENING_QUESTIONS[day - 1] ?? null;
}

/** Passage titles of Reading Marathon days 1–20. */
export const READING_TITLES = [
  "A survivor's story",
  "Ahead of its Time",
  "Sleep Study on Modern-Day Hunter-Gatherers Dispels Popular Notions",
  "The Baobabs of Madagascar",
  "The History of the Chicken",
  "The History of the Pencil (version 2)",
  "The Importance of Business Cards",
  "Coins – the first form of money",
  "Coral Reefs",
  "Dark Chocolate's Health-giving Benefits",
  "Growing more for less",
  "Is Graffiti Art or Crime?",
  "Nanotechnology: the Science of the Very Small",
  "Roller coaster: the great fairground attraction",
  "Elephant Communication",
  "Flower Power",
  "Living Dunes",
  "Robert Louis Stevenson",
  "Science and filmmaking",
  "Whale Culture",
];
