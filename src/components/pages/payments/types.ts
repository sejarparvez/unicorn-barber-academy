import { formatDate } from '@/lib/format';
import { enrollmentBalance } from '@/lib/pricing';

export type PaymentMethod =
	| 'cash'
	| 'bkash'
	| 'nagad'
	| 'bank'
	| 'card'
	| 'other';

export const PAYMENT_METHODS = [
	'cash',
	'bkash',
	'nagad',
	'bank',
	'card',
	'other',
] as const satisfies readonly PaymentMethod[];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
	cash: 'Cash',
	bkash: 'bKash',
	nagad: 'Nagad',
	bank: 'Bank transfer',
	card: 'Card',
	other: 'Other',
};

/** A single recorded payment, shared by the student and admin views. */
export type PaymentRecord = {
	id: string;
	amount: number;
	refundedAmount: number;
	method: PaymentMethod;
	reference: string | null;
	note: string | null;
	paidAt: string;
	createdAt: string;
};

export type PaymentTotals = {
	totalDue: number;
	totalPaid: number;
	balance: number;
	isPaidOff: boolean;
};

/** Adds up a due amount against the payments made so far. */
export function paymentTotals(
	totalDue: number,
	payments: { amount: number }[],
	refunds: { amount: number }[] = [],
): PaymentTotals {
	const paid = payments.reduce((sum, payment) => sum + payment.amount, 0);
	const balance = enrollmentBalance({
		agreedPrice: totalDue,
		payments,
		refunds,
	});

	return {
		totalDue,
		totalPaid: paid,
		balance,
		isPaidOff: balance === 0 && paid >= totalDue,
	};
}

export function formatPaymentDate(value: string) {
	return formatDate(value);
}
