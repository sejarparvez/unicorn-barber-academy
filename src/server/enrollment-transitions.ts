import type { EnrollmentStatus } from '@/components/pages/enroll/types';

/** Terminal states cannot be changed without an explicit reinstatement flow. */
export const ALLOWED_TRANSITIONS: Record<
	EnrollmentStatus,
	readonly EnrollmentStatus[]
> = {
	applied: ['waitlisted', 'rejected', 'active', 'withdrawn'],
	waitlisted: ['active', 'rejected', 'withdrawn'],
	rejected: [],
	active: ['completed', 'withdrawn'],
	completed: [],
	withdrawn: [],
};

export function assertValidTransition(
	current: EnrollmentStatus,
	next: EnrollmentStatus,
): void {
	if (current === next) {
		return;
	}

	if (!ALLOWED_TRANSITIONS[current].includes(next)) {
		throw new Error(`Cannot change an application from ${current} to ${next}.`);
	}
}
