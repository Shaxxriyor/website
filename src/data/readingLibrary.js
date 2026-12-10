import { readingPractice } from './readingPractice.js';
import { waveReading } from './waveReading.js';

// Every Reading Practice passage: the WAVE folders first, then the main library.
export const readingLibrary = [...waveReading, ...readingPractice];
