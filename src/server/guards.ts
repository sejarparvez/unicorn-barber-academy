/**
 * Pure, dependency-free guards for destructive and enrolment decisions.
 * Kept separate from server functions so they can be unit-tested without a DB
 * or an auth session.
 */

/** Programs with batches must be archived (hidden), not hard-deleted. */
export function assertProgramDeletable(batchCount: number): void {
	if (batchCount > 0) {
		throw new Error(
			'Archive this program instead — it has batches and student records.',
		);
	}
}

/** Batches with enrolments must be archived (hidden), not hard-deleted. */
export function assertBatchDeletable(enrolmentCount: number): void {
	if (enrolmentCount > 0) {
		throw new Error(
			'Archive this batch instead — it has applicants, payments or certificates.',
		);
	}
}

/** A hidden program cannot be applied to, even if its batch is visible. */
export function assertProgramVisible(programHidden: boolean): void {
	if (programHidden) {
		throw new Error('This program is not currently available.');
	}
}
