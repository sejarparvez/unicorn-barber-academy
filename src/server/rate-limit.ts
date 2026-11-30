import { getRequestHeaders } from '@tanstack/react-start/server';

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/**
 * Lightweight in-process rate limiter for public server functions.
 * NOTE: this is per-process. On a multi-instance or serverless deployment, pair
 * it with platform-level rate limiting or a shared store (e.g. Redis).
 */
export function rateLimit(action: string, max: number, windowMs: number): void {
	const headers = getRequestHeaders();
	const ip =
		headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
		headers.get('x-real-ip') ||
		'unknown';
	const key = `${action}:${ip}`;
	const now = Date.now();

	// Cheap periodic cleanup so the map cannot grow without bound.
	if (buckets.size > 1000) {
		for (const [bucketKey, bucket] of buckets) {
			if (bucket.resetAt <= now) {
				buckets.delete(bucketKey);
			}
		}
	}

	const bucket = buckets.get(key);
	if (!bucket || bucket.resetAt <= now) {
		buckets.set(key, { count: 1, resetAt: now + windowMs });
		return;
	}

	if (bucket.count >= max) {
		throw new Error('Too many requests. Please try again shortly.');
	}

	bucket.count += 1;
}
