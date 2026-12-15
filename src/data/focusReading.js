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
  { id: 'p3-facial-expressions', passage: 3, title: 'Facial Expressions', sub: 'The expressions that mean the same thing wherever you go', image: img('facial-expressions') },
  { id: null, passage: 3, title: 'Expansion of the World’s Deserts', sub: 'How “desertification” south of the Sahara became a UN concern', image: img('expansion-of-deserts') },
  { id: 'p2-bravery-and-courage', passage: 2, title: 'Bravery and Courage', sub: 'A psychologist argues that courage is a habit anyone can learn', image: img('bravery-and-courage') },
  { id: null, passage: 2, title: 'Rocket Science', sub: 'Peter Beck builds rockets in New Zealand', image: img('rocket-science') },
  { id: 'p3-mark-strizic-a-career-of-an-australian-photographer', passage: 3, title: 'Mark Strizic', sub: 'The career of an Australian photographer', image: img('mark-strizic') },
  { id: null, passage: 1, title: 'James Hargreaves and the Spinning Jenny', sub: 'The carpenter who mechanised spinning', image: img('james-hargreaves') },
  { id: 'p3-the-new-zealand-writer-margaret-mahy', passage: 3, title: 'Margaret Mahy', sub: 'Fifty years of New Zealand writing for children and teenagers', image: img('margaret-mahy') },
  { id: 'p3-linguistic-diversity', passage: 3, title: 'Linguistic Diversity', sub: 'More than half of the world’s languages are at risk', image: img('linguistic-diversity') },
  { id: 'p3-rights-for-apes', passage: 3, title: 'Rights for Apes', sub: 'The campaign to give great apes basic rights', image: img('rights-for-apes') },
  { id: 'p2-nanotechnology-the-science-of-the-very-small', passage: 2, title: 'Nanotechnology', sub: 'The science of the very small', image: img('nanotechnology') },
];
