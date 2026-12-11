import { readingPractice } from './readingPractice.js';
import { waveReading } from './waveReading.js';

const inWave = new Set(waveReading.map((p) => p.id));

// The main library without the passages that sit in a WAVE folder, so none is listed twice.
export const mainReading = readingPractice.filter((p) => !inWave.has(p.id));

// Every Reading Practice passage: the WAVE folders first, then the main library.
export const readingLibrary = [...waveReading, ...mainReading];
