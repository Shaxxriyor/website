// Focus Reading: passages that may appear in the December exams. `id` is the Reading
// Practice test that opens. Without one, `read` names the text-only page
// (content/practice/reading/focus-<read>.html, built by scripts/make-focus-reads.mjs).
const img = (name) => `${import.meta.env.BASE_URL}focus/${name}.webp`;

export const focusReading = [
  { id: null, read: 'heart-of-the-community', passage: 2, title: 'Heart of the Community', sub: 'New Zealand’s corner shop, the ‘dairy’, as a national institution', image: img('heart-of-the-community') },
  { id: null, read: 'are-dreams-really-meaningful', passage: 1, title: 'Are Dreams Really Meaningful?', sub: 'A dream researcher describes the development of dream analysis', image: img('are-dreams-really-meaningful') },
  { id: 'p2-coral-reefs', passage: 2, title: 'Coral Reefs', sub: 'Who depends on the reefs of the tropics, and how much', image: img('coral-reefs') },
  { id: 'p2-understanding-climate-change', passage: 2, title: 'Understanding Climate Change', sub: 'Could the writings of 18th-century sailors explain today’s climate?', image: img('understanding-climate-change') },
  { id: 'p2-muscle-loss', passage: 2, title: 'Muscle Loss', sub: 'Towards a drug that stops the body destroying unused muscle', image: img('muscle-loss') },
  { id: null, read: 'red-and-brown-seaweed', passage: 2, title: 'Red and Brown Seaweed', sub: 'Successful marine organisms that are not true plants', image: img('red-and-brown-seaweed') },
  { id: 'p3-the-tuatara-past-and-future', passage: 3, title: 'The Tuatara – Past and Future', sub: 'New Zealand’s ancient reptile and its conservation', image: img('the-tuatara') },
  { id: 'p1-pluto-seen-up-close-for-the-first-time', passage: 1, title: 'Pluto Seen up Close for the First Time', sub: 'NASA’s New Horizons flyby photographs Pluto and its moons', image: img('pluto') },
  { id: 'p3-facial-expression', passage: 3, title: 'Facial Expressions', sub: 'The expressions that mean the same thing wherever you go', image: img('facial-expressions') },
];
