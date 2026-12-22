// The site's sections: their tabs and colours.
import {
  ReadingIcon,
  ListeningIcon,
  VocabularyIcon,
  MockTestIcon,
  SparkleIcon,
} from '../components/Icons.jsx';

// Each section's colour, shared by its tab and its home card.
export const sectionTones = {
  'reading-practice': 'rose',
  'listening-practice': 'lilac',
  vocabulary: 'sky',
  mock: 'lemon',
  prediction: 'sky',
};

export const categories = [
  { id: 'all', label: 'All' },
  { id: 'reading-practice', label: 'Reading Practice', icon: ReadingIcon },
  { id: 'listening-practice', label: 'Listening Practice', icon: ListeningIcon },
  { id: 'vocabulary', label: 'Vocabulary', icon: VocabularyIcon },
  { id: 'prediction', label: 'December–January Prediction', icon: SparkleIcon },
  { id: 'mock', label: 'Mock Tests', icon: MockTestIcon },
];

// The tabs on the Reading pages: Reading sections only. An id is the page's address.
export const readingTabs = [
  { id: 'reading-practice', label: 'Reading Practice', icon: ReadingIcon },
  { id: 'prediction/reading', label: 'Reading Prediction', icon: SparkleIcon },
];

// The tabs on the Listening pages: Listening sections only.
export const listeningTabs = [
  { id: 'listening-practice', label: 'Listening Practice', icon: ListeningIcon },
  { id: 'prediction/listening', label: 'Listening Prediction', icon: SparkleIcon },
];
