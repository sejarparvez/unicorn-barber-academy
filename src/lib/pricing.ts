/**
 * Single source of truth for enrolment fee math.
 *
 * Due amounts come from the snapshot on the enrolment (`agreedPrice`), not the
 * mutable Program.price. Discount and refund inputs are accepted now so later
 * phases can add them without changing every caller.
 */
export type DiscountInput = {
	type: 'fixed' | 'percent';
	/** Fixed: whole Taka. Percent: basis points (1250 = 12.50%). */
	value: number;
	agreedPrice: number;
};

/** Resolves a discount to a whole-Taka amount, never above the agreed price. */
export function discountAmountFor({
	type,
	value,
	agreedPrice,
}: DiscountInput): number {
	if (type === 'fixed') {
		return Math.min(Math.max(value, 0), agreedPrice);
	}
	// Percentages are stored in basis points so the math stays in integers.
	return Math.min(Math.round((agreedPrice * value) / 10000), agreedPrice);
}

export type FeeSource = {
	agreedPrice: number;
	discountAmount?: number;
	payments: { amount: number }[];
	refunds?: { amount: number }[];
};

export function totalPaid(source: Pick<FeeSource, 'payments'>): number {
	return source.payments.reduce((sum, payment) => sum + payment.amount, 0);
}

export function totalRefunded(source: Pick<FeeSource, 'refunds'>): number {
	return (source.refunds ?? []).reduce((sum, refund) => sum + refund.amount, 0);
}

/** List price minus any granted discount, never negative. */
export function enrollmentPayable(
	source: Pick<FeeSource, 'agreedPrice' | 'discountAmount'>,
): number {
	return Math.max(source.agreedPrice - (source.discountAmount ?? 0), 0);
}

/** What the student still owes after payments and refunds. */
export function enrollmentBalance(source: FeeSource): number {
	const netPaid = totalPaid(source) - totalRefunded(source);
	return Math.max(enrollmentPayable(source) - netPaid, 0);
}

/** How much of a payment can still be refunded after previous partial refunds. */
export function remainingRefundable(
	paymentAmount: number,
	refunds: { amount: number }[],
): number {
	return Math.max(paymentAmount - totalRefunded({ refunds }), 0);
}

/** Money paid beyond the payable amount — handled by the refund workflow. */
export function enrollmentCredit(source: FeeSource): number {
	const netPaid = totalPaid(source) - totalRefunded(source);
	return Math.max(netPaid - enrollmentPayable(source), 0);
}
