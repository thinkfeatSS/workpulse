/**
 * Performance utilities — memoization, debounce, throttle, shallow comparison.
 * Designed for RN/Zustand store selectors and expensive computations.
 */

/**
 * Memoize a function with a single argument using a Map cache.
 * Cache entries are evicted when the cache exceeds `maxSize`.
 */
export function memoizeOne<K, V>(fn: (key: K) => V, maxSize = 50): (key: K) => V {
  const cache = new Map<K, V>();

  return (key: K): V => {
    if (cache.has(key)) return cache.get(key)!;

    const result = fn(key);
    cache.set(key, result);

    if (cache.size > maxSize) {
      // Evict oldest entry
      const first = cache.keys().next().value;
      if (first !== undefined) cache.delete(first);
    }

    return result;
  };
}

/**
 * Memoize an expensive computation keyed by a serializable arg.
 * Uses JSON.stringify for cache keys — best for small objects/primitives.
 */
export function memoize<A extends unknown[], R>(
  fn: (...args: A) => R,
  maxSize = 100,
): (...args: A) => R {
  const cache = new Map<string, R>();

  return (...args: A): R => {
    const key = JSON.stringify(args);
    if (cache.has(key)) return cache.get(key)!;

    const result = fn(...args);
    cache.set(key, result);

    if (cache.size > maxSize) {
      const first = cache.keys().next().value;
      if (first !== undefined) cache.delete(first);
    }

    return result;
  };
}

/**
 * Shallow comparison of two objects — useful for Zustand selector equality.
 */
export function shallowEqual<T extends Record<string, unknown>>(a: T, b: T): boolean {
  if (a === b) return true;
  if (!a || !b) return false;

  const keysA = Object.keys(a);
  const keysB = Object.keys(b);

  if (keysA.length !== keysB.length) return false;
  for (const key of keysA) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

/**
 * Debounce a function — delays execution until `wait` ms after last call.
 */
export function debounce<A extends unknown[]>(
  fn: (...args: A) => void,
  wait: number,
): ((...args: A) => void) & { cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: A) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };

  debounced.cancel = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  return debounced;
}

/**
 * Throttle a function — executes at most once per `limit` ms.
 */
export function throttle<A extends unknown[]>(
  fn: (...args: A) => void,
  limit: number,
): (...args: A) => void {
  let lastRun = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  return (...args: A) => {
    const now = Date.now();
    const remaining = limit - (now - lastRun);

    if (remaining <= 0) {
      if (timer) { clearTimeout(timer); timer = null; }
      lastRun = now;
      fn(...args);
    } else if (!timer) {
      timer = setTimeout(() => {
        lastRun = Date.now();
        timer = null;
        fn(...args);
      }, remaining);
    }
  };
}
