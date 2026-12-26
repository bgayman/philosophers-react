// Lazy-loads Apple MapKit JS only when a map component mounts, avoiding render-blocking JS on every page.

const MAPKIT_SRC = 'https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js';

let mapKitPromise: Promise<typeof mapkit> | null = null;
let initialized = false;

function initMapKit(mk: typeof mapkit) {
  if (initialized) return;
  initialized = true;
  mk.init({
    authorizationCallback(done: (token: string) => void) {
      fetch('/mapkit-token')
        .then((res) => {
          if (!res.ok) throw new Error('MapKit token fetch failed: ' + res.status);
          return res.text();
        })
        .then((token) => {
          const trimmed = token.trim();
          if (trimmed) done(trimmed);
        })
        .catch((err) => {
          console.error(err);
        });
    },
  });
}

export function loadMapKit(): Promise<typeof mapkit> {
  const existing = (window as unknown as { mapkit?: typeof mapkit }).mapkit;
  if (existing) {
    initMapKit(existing);
    return Promise.resolve(existing);
  }
  if (mapKitPromise) return mapKitPromise;

  mapKitPromise = new Promise<typeof mapkit>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = MAPKIT_SRC;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => {
      const mk = (window as unknown as { mapkit?: typeof mapkit }).mapkit;
      if (!mk) {
        mapKitPromise = null;
        reject(new Error('MapKit script loaded without global mapkit'));
        return;
      }
      initMapKit(mk);
      resolve(mk);
    };
    script.onerror = () => {
      mapKitPromise = null;
      reject(new Error('Failed to load Apple MapKit JS'));
    };
    document.head.appendChild(script);
  });

  return mapKitPromise;
}
