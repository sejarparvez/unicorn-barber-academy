import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatDate, formatDateTime, formatTaka } from './format';

describe('formatDate', () => {
	it('uses Asia/Dhaka, not UTC, for dates near midnight', () => {
		// 18:30 UTC is 00:30 the next day in Dhaka.
		assert.equal(formatDate('2026-01-01T18:30:00Z'), '2 Jan 2026');
	});

	it('supports the long month form', () => {
		assert.equal(formatDate('2026-01-01T18:30:00Z', 'long'), '2 January 2026');
	});

	it('returns a dash for missing or invalid values', () => {
		assert.equal(formatDate(null), '—');
		assert.equal(formatDate(undefined), '—');
		assert.equal(formatDate('not-a-date'), '—');
	});
});

describe('formatDateTime', () => {
	it('includes the local time', () => {
		const result = formatDateTime('2026-01-01T18:30:00Z');
		assert.match(result, /2 Jan 2026/);
		assert.match(result, /00:30/);
	});
});

describe('formatTaka', () => {
	it('formats whole amounts with thousands separators', () => {
		assert.equal(formatTaka(12000), '৳12,000');
	});
});
