import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	assertBatchDeletable,
	assertProgramDeletable,
	assertProgramVisible,
} from './guards';

describe('destructive-action guards', () => {
	it('allows deleting a program with no batches', () => {
		assert.doesNotThrow(() => assertProgramDeletable(0));
	});

	it('blocks deleting a program that has batches', () => {
		assert.throws(
			() => assertProgramDeletable(1),
			/Archive this program instead/,
		);
		assert.throws(
			() => assertProgramDeletable(7),
			/Archive this program instead/,
		);
	});

	it('allows deleting a batch with no enrolments', () => {
		assert.doesNotThrow(() => assertBatchDeletable(0));
	});

	it('blocks deleting a batch that has enrolments', () => {
		assert.throws(() => assertBatchDeletable(1), /Archive this batch instead/);
		assert.throws(() => assertBatchDeletable(25), /Archive this batch instead/);
	});
});

describe('enrolment visibility guard', () => {
	it('allows applications to a visible program', () => {
		assert.doesNotThrow(() => assertProgramVisible(false));
	});

	it('blocks applications to a hidden program', () => {
		assert.throws(() => assertProgramVisible(true), /not currently available/);
	});
});
