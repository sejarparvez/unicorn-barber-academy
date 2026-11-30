import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
	discountAmountFor,
	enrollmentBalance,
	enrollmentCredit,
	enrollmentPayable,
	remainingRefundable,
	totalPaid,
	totalRefunded,
} from './pricing';

const source = (
	overrides: Partial<Parameters<typeof enrollmentBalance>[0]>,
) => ({
	agreedPrice: 12000,
	payments: [] as { amount: number }[],
	...overrides,
});

describe('discountAmountFor', () => {
	it('computes fixed discounts', () => {
		assert.equal(
			discountAmountFor({ type: 'fixed', value: 2000, agreedPrice: 12000 }),
			2000,
		);
	});

	it('computes percentages in basis points with half-up rounding', () => {
		assert.equal(
			discountAmountFor({ type: 'percent', value: 1250, agreedPrice: 9999 }),
			1250,
		);
		assert.equal(
			discountAmountFor({ type: 'percent', value: 1250, agreedPrice: 12000 }),
			1500,
		);
	});

	it('never discounts more than the agreed fee', () => {
		assert.equal(
			discountAmountFor({ type: 'fixed', value: 20000, agreedPrice: 12000 }),
			12000,
		);
		assert.equal(
			discountAmountFor({ type: 'percent', value: 15000, agreedPrice: 12000 }),
			12000,
		);
	});
});

describe('enrollment pricing', () => {
	it('uses the agreed price, not a mutable program price', () => {
		assert.equal(enrollmentPayable({ agreedPrice: 12000 }), 12000);
		assert.equal(
			enrollmentBalance(source({ payments: [{ amount: 5000 }] })),
			7000,
		);
	});

	it('counts payments and clamps the balance at zero', () => {
		assert.equal(
			totalPaid(source({ payments: [{ amount: 5000 }, { amount: 2000 }] })),
			7000,
		);
		assert.equal(
			enrollmentBalance(source({ payments: [{ amount: 15000 }] })),
			0,
		);
	});

	it('exposes overpayment as credit instead of hiding it', () => {
		const input = source({ payments: [{ amount: 15000 }] });
		assert.equal(enrollmentCredit(input), 3000);
	});

	it('applies a discount snapshot when present', () => {
		const input = source({
			discountAmount: 1500,
			payments: [{ amount: 5000 }],
		});
		assert.equal(enrollmentPayable(input), 10500);
		assert.equal(enrollmentBalance(input), 5500);
	});

	it('never lets a discount make payable negative', () => {
		assert.equal(
			enrollmentPayable({ agreedPrice: 100, discountAmount: 500 }),
			0,
		);
	});

	it('limits refunds to the unrefunded part of a payment', () => {
		assert.equal(
			remainingRefundable(10000, [{ amount: 3000 }, { amount: 2000 }]),
			5000,
		);
		assert.equal(remainingRefundable(10000, [{ amount: 10000 }]), 0);
	});

	it('subtracts refunds from paid when computing the balance', () => {
		const input = source({
			payments: [{ amount: 8000 }],
			refunds: [{ amount: 3000 }],
		});
		assert.equal(totalRefunded(input), 3000);
		assert.equal(enrollmentBalance(input), 7000);
	});
});
