import { expect } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';

// Register jest-dom matchers (toBeInTheDocument, toHaveTextContent, ...).
// With `globals: true` the tests use the global `expect`, which is a separate object
// from the one imported from 'vitest' in this Vitest version, so extend both.
expect.extend(matchers);
globalThis.expect?.extend(matchers);

// jsdom has no matchMedia; react-hot-toast calls it (prefers-reduced-motion) when <Toaster /> renders.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}
// React Testing Library cleans up automatically because `globals: true` is set in vite.config.js.

// jsdom has no matchMedia, which react-hot-toast uses to check "prefers-reduced-motion".
globalThis.matchMedia ??= (query) => ({
  matches: false,
  media: query,
  addEventListener: () => {},
  removeEventListener: () => {},
  addListener: () => {},
  removeListener: () => {},
});
