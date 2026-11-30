/**
 * One scope for money figures across the admin payments page and dashboard.
 * Withdrawn and rejected enrolments are excluded: their balances are not
 * collectable and their payments are handled as refunds (tracked separately).
 */
const COUNTED_STATUSES = new Set([
	'applied',
	'waitlisted',
	'active',
	'completed',
]);

type EnrollmentTotals = {
	status: string;
	batch: { program: { price: number } };
	payments: { amount: number }[];
};

export function summarizeFinances(enrollments: EnrollmentTotals[]) {
	const counted = enrollments.filter((enrollment) =>
		COUNTED_STATUSES.has(enrollment.status),
	);

	let collected = 0;
	let outstanding = 0;

	for (const enrollment of counted) {
		const paid = enrollment.payments.reduce(
			(total, payment) => total + payment.amount,
			0,
		);
		collected += paid;
		outstanding += Math.max(enrollment.batch.program.price - paid, 0);
	}

	return {
		collected,
		outstanding,
		activeStudents: counted.filter(
			(enrollment) => enrollment.status === 'active',
		).length,
	};
}
