import { API_BASE } from './account/passkeyApi';

export type Counter = 'photo:original' | 'photo:polaroid' | 'photo:booth' | 'photo:postcard'
  | 'faces:camera' | 'postcard:philosophize' | 'philosophize:rewrite' | 'philosophize:symposium';

/** Add one to an anonymous running count on the API's metrics page. The
    request carries the name and nothing else, and a failure is ignored. */
export function count(name: Counter) {
  if (process.env.NODE_ENV !== 'production') return;
  try {
    fetch(API_BASE + '/events/' + name, { method: 'POST', keepalive: true, credentials: 'omit' }).catch(() => undefined);
  } catch { /* Counting must never get in the way. */ }
}
