# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The teacher's own IELTS students in Uzbekistan (confirmed). They prepare for the computer-delivered (CDI) IELTS exam and use the site daily, often on a phone, between lessons. The teacher opens sections per student; a visitor who is not signed in may try one item per section. The teacher also uses the site (students, practice and mock results pages).

## Product Purpose

A library of IELTS practice material in the CDI exam format: full Listening tests (WAVE tests grouped by wave, Listening Practice), Reading passages, Focus Reading, monthly Predictions (Listening parts, Reading tests, Writing Task 1 and Task 2), 20-day Reading and Listening Marathons, Vocabulary flashcards with Uzbek translations, and full Mock Tests. Every score is saved so the teacher can follow each student. Success: a student opens the site and starts the right test in one or two taps.

## Positioning

Real exam-format tests in the CDI interface the student will meet on exam day, prepared and curated by their own teacher, with Uzbek translations and per-student progress the teacher sees.

## Operating Context

- Tests open as separate locked HTML pages (`/content/...`) in the CDI exam interface; the React app is the library and dashboard around them.
- Access per section is granted by the teacher; the server enforces it.
- Students come from the teacher's Telegram channel @READING_CDI.
- A Rating page ranks students; each student has a profile with attempts and scores.

## Capabilities and Constraints

- Vite + React SPA with hash routes, deployed on Vercel; content folder is near Vercel's 250 MB function limit.
- Main action on the home page: start a test right away (confirmed).
- Speaking material does not exist; do not show Speaking sections.

## Brand Commitments

- Name and wordmark: READING_CDI (logo mark: laptop with an "R" and a checklist).
- Interface copy is English; Uzbek appears in translations.

## Evidence on Hand

Real counts from `src/data/*`: WAVE Listening tests, Listening Practice tests, Reading passages, Focus Reading passages, Prediction parts and tests, Writing prediction tasks, 20-day marathons, about 2,952 vocabulary cards, mock tests. No testimonials, band-score claims or student numbers exist; do not invent them.

## Product Principles

1. One tap from the home page to a test.
2. Exam realism: material looks and works like the CDI exam.
3. Progress is visible to the student and the teacher.
4. Phone first: most use is on a phone between lessons.
