import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { summarizeFinances } from './payment-totals';

const enrollment = (status: string, price: number, payments: number[]) => ({
	status,
	agreedPrice: price,
	payments: payments.map((amount) => ({ amount })),
});

describe('summarizeFinances', () => {
	it('counts paid and outstanding amounts for active enrollments', () => {
		const result = summarizeFinances([
			enrollment('active', 10000, [6000, 2000]),
			enrollment('completed', 8000, [8000]),
		]);
		assert.equal(result.collected, 16000);
		assert.equal(result.outstanding, 2000);
		assert.equal(result.activeStudents, 1);
	});

	it('excludes withdrawn and rejected enrolments from both figures', () => {
		const result = summarizeFinances([
			enrollment('active', 10000, [5000]),
			enrollment('withdrawn', 10000, [4000]),
			enrollment('rejected', 10000, [1000]),
		]);
		assert.equal(result.collected, 5000);
		assert.equal(result.outstanding, 5000);
	});

	it('clamps overpayments to a zero balance', () => {
		const result = summarizeFinances([enrollment('active', 100, [150])]);
		assert.equal(result.collected, 150);
		assert.equal(result.outstanding, 0);
	});

	it('subtracts refunds from collected and restores the balance', () => {
		const result = summarizeFinances([
			{
				...enrollment('active', 10000, [8000]),
				refunds: [{ amount: 3000 }],
			},
		]);
		assert.equal(result.collected, 5000);
		assert.equal(result.outstanding, 5000);
	});
});
