import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assertValidTransition } from './enrollment-transitions';

describe('enrollment status transitions', () => {
	it('allows the normal admission path', () => {
		assert.doesNotThrow(() => assertValidTransition('applied', 'active'));
		assert.doesNotThrow(() => assertValidTransition('waitlisted', 'active'));
		assert.doesNotThrow(() => assertValidTransition('active', 'completed'));
		assert.doesNotThrow(() => assertValidTransition('applied', 'rejected'));
	});

	it('allows an unchanged status (idempotent admin retries)', () => {
		assert.doesNotThrow(() => assertValidTransition('active', 'active'));
	});

	it('blocks backwards and out-of-terminal-state moves', () => {
		assert.throws(
			() => assertValidTransition('completed', 'applied'),
			/Cannot change an application/,
		);
		assert.throws(() => assertValidTransition('rejected', 'active'));
		assert.throws(() => assertValidTransition('active', 'rejected'));
		assert.throws(() => assertValidTransition('withdrawn', 'active'));
	});
});
