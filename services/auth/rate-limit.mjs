// Better Auth supplies the IP, path and policy. Anchor each window at the first
// request so continuous traffic from a shared app server cannot extend it.
export function rateLimitStorage(now = Date.now) {
  const buckets = new Map();
  setInterval(() => {
    const time = now();
    for (const [key, bucket] of buckets) if (bucket.end <= time) buckets.delete(key);
  }, 60_000).unref();

  return {
    async consume(key, { window, max }) {
      const time = now();
      let bucket = buckets.get(key);
      if (!bucket || time >= bucket.end) {
        if (!bucket && buckets.size >= 100_000) return { allowed: false, retryAfter: 60 };
        bucket = { count: 0, end: time + window * 1000 };
        buckets.set(key, bucket);
      }
      if (bucket.count >= max) return { allowed: false, retryAfter: Math.ceil((bucket.end - time) / 1000) };
      bucket.count++;
      return { allowed: true, retryAfter: null };
    },
  };
}
