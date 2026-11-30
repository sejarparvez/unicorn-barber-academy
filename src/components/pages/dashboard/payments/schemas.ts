import { z } from 'zod';
import { PAYMENT_METHODS } from '@/components/pages/payments/types';

export const paymentSchema = z.object({
	enrollmentId: z.string().trim().min(1, 'Choose a student.'),
	amount: z
		.number()
		.int('Amount must be a whole number.')
		.min(1, 'Amount must be at least ৳1.')
		.max(10_000_000, 'Amount looks too large.'),
	method: z.enum(PAYMENT_METHODS, { message: 'Choose a payment method.' }),
	reference: z
		.string()
		.trim()
		.max(120, 'Reference must be 120 characters or fewer.'),
	note: z.string().trim().max(500, 'Note must be 500 characters or fewer.'),
	// Required when the amount exceeds the student's current balance.
	creditReason: z.string().trim().max(300).optional(),
	paidAt: z.iso
		.date('Choose a valid payment date.')
		.refine(
			(value) =>
				value <=
				new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
			'Payment date cannot be in the future.',
		),
});

export type PaymentFormValues = z.infer<typeof paymentSchema>;
