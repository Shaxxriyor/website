import { useEffect, useState } from 'react';

// Hash routes (#/students/12) need no server rewrites on any host.
const MOVED = {
  'wave-listening': 'listening-practice',
  'listening-marathon': 'listening-practice',
  'reading-marathon': 'reading-practice',
  'focus-reading': 'reading-practice',
};

function parse() {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  // `sub` keeps the second part as text (#/prediction/reading); `id` is it as a number.
  // Addresses of removed pages open the page that took their place.
  const name = MOVED[parts[0]] ?? (parts[0] || 'home');
  return { name, id: parts[1] ? Number(parts[1]) : null, sub: parts[1] || null };
}

export function useRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => {
      setRoute(parse());
      document.querySelector('.main')?.scrollTo({ top: 0 });
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}

export const navigate = (path) => {
  window.location.hash = path;
};
