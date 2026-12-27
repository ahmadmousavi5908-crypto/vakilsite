export function createStaleWhileRevalidateLoader(
  loader,
  { ttlMs = 30_000, retryMs = 5_000, now = () => Date.now() } = {},
) {
  if (typeof loader !== "function") {
    throw new TypeError("A cache loader function is required.");
  }

  let hasValue = false;
  let value;
  let expiresAt = 0;
  let pending = null;

  return function getCachedValue() {
    const currentTime = now();
    if (hasValue && currentTime < expiresAt) {
      return Promise.resolve(value);
    }

    if (hasValue) {
      if (!pending) {
        pending = Promise.resolve()
          .then(loader)
          .then((nextValue) => {
            value = nextValue;
            expiresAt = now() + Math.max(0, ttlMs);
          })
          .catch(() => {
            expiresAt = now() + Math.max(0, retryMs);
          })
          .finally(() => {
            pending = null;
          });
      }
      return Promise.resolve(value);
    }

    if (!pending) {
      pending = Promise.resolve()
        .then(loader)
        .then((nextValue) => {
          value = nextValue;
          hasValue = true;
          expiresAt = now() + Math.max(0, ttlMs);
          return value;
        })
        .finally(() => {
          pending = null;
        });
    }

    return pending;
  };
}
