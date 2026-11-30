import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { paymentSchema } from '@/components/pages/dashboard/payments/schemas';
import {
	PAYMENT_METHODS,
	type PaymentRecord,
	type PaymentTotals,
	paymentTotals,
} from '@/components/pages/payments/types';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { enrollmentBalance, remainingRefundable } from '@/lib/pricing';
import { logAudit } from '@/server/audit';
import type { Prisma } from '../../../prisma/generated/prisma/client';
import { summarizeFinances } from '../payment-totals';

const PAYMENT_INCLUDE = {
	enrollment: {
		select: {
			id: true,
			admissionNo: true,
			user: { select: { name: true, email: true } },
			batch: {
				select: { name: true, program: { select: { title: true } } },
			},
		},
	},
	recordedBy: { select: { name: true } },
} as const satisfies Prisma.PaymentInclude;

type PaymentRow = Prisma.PaymentGetPayload<{ include: typeof PAYMENT_INCLUDE }>;

export type AdminPayment = PaymentRecord & {
	enrollmentId: string;
	studentName: string;
	studentEmail: string;
	admissionNo: string | null;
	programTitle: string;
	batchName: string;
	recordedByName: string | null;
	refundedAmount: number;
};

export type AdminPaymentStats = {
	collected: number;
	outstanding: number;
	paymentCount: number;
	enrolledStudents: number;
};

export type AdminPayments = {
	payments: AdminPayment[];
	stats: AdminPaymentStats;
};

function toAdminPayment(row: PaymentRow): AdminPayment {
	return {
		id: row.id,
		amount: row.amount,
		refundedAmount: row.refundedAmount,
		method: row.method,
		reference: row.reference,
		note: row.note,
		paidAt: row.paidAt.toISOString(),
		createdAt: row.createdAt.toISOString(),
		enrollmentId: row.enrollmentId,
		studentName: row.enrollment.user.name,
		studentEmail: row.enrollment.user.email,
		admissionNo: row.enrollment.admissionNo,
		programTitle: row.enrollment.batch.program.title,
		batchName: row.enrollment.batch.name,
		recordedByName: row.recordedBy?.name ?? null,
	};
}

export const getAdminPayments = createServerFn({ method: 'GET' }).handler(
	async (): Promise<AdminPayments> => {
		await ensureAdmin();

		const [rows, enrollments] = await Promise.all([
			db.payment.findMany({
				orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
				include: PAYMENT_INCLUDE,
			}),
			db.enrollment.findMany({
				select: {
					status: true,
					agreedPrice: true,
					discountAmount: true,
					payments: { select: { amount: true } },
					refunds: { select: { amount: true } },
				},
			}),
		]);

		const payments = rows.map(toAdminPayment);
		const finances = summarizeFinances(enrollments);

		return {
			payments,
			stats: {
				collected: finances.collected,
				outstanding: finances.outstanding,
				paymentCount: payments.length,
				enrolledStudents: finances.activeStudents,
			},
		};
	},
);

export type PaymentEnrollmentOption = PaymentTotals & {
	id: string;
	label: string;
	studentName: string;
	programTitle: string;
	batchName: string;
};

/** Enrolments an admin can record a payment against. */
export const getPaymentFormOptions = createServerFn({ method: 'GET' }).handler(
	async (): Promise<PaymentEnrollmentOption[]> => {
		await ensureAdmin();

		const rows = await db.enrollment.findMany({
			where: { status: { in: ['active', 'completed'] } },
			orderBy: [{ user: { name: 'asc' } }],
			select: {
				id: true,
				user: { select: { name: true } },
				agreedPrice: true,
				discountAmount: true,
				batch: {
					select: {
						name: true,
						program: { select: { title: true } },
					},
				},
				payments: { select: { amount: true } },
				refunds: { select: { amount: true } },
			},
		});

		return rows.map((row) => {
			const totals = paymentTotals(
				Math.max(row.agreedPrice - row.discountAmount, 0),
				row.payments,
				row.refunds,
			);
			const programTitle = row.batch.program.title;
			const batchName = row.batch.name;

			return {
				id: row.id,
				label: `${row.user.name} — ${programTitle} (${batchName})`,
				studentName: row.user.name,
				programTitle,
				batchName,
				...totals,
			};
		});
	},
);

const idSchema = z.object({ id: z.string().trim().min(1) });

const refundSchema = z.object({
	paymentId: z.string().trim().min(1),
	amount: z
		.number()
		.int('Refund amount must be a whole number.')
		.min(1, 'Refund must be at least ৳1.'),
	method: z.enum(PAYMENT_METHODS, { message: 'Choose a refund method.' }),
	reason: z.string().trim().min(5, 'Please give a reason for the refund.'),
	reference: z.string().trim().max(120).optional().default(''),
});

export type EnrollmentPayments = PaymentTotals & {
	enrollmentId: string;
	admissionNo: string | null;
	studentName: string;
	programTitle: string;
	batchName: string;
	payments: AdminPayment[];
};

/** Payment history for one enrolment, used on the application detail page. */
export const getEnrollmentPayments = createServerFn({ method: 'GET' })
	.validator((input: unknown) => idSchema.parse(input))
	.handler(async ({ data }): Promise<EnrollmentPayments | null> => {
		await ensureAdmin();

		const row = await db.enrollment.findUnique({
			where: { id: data.id },
			select: {
				id: true,
				admissionNo: true,
				user: { select: { name: true, email: true } },
				agreedPrice: true,
				discountAmount: true,
				batch: {
					select: {
						name: true,
						program: { select: { title: true } },
					},
				},
				payments: {
					orderBy: { paidAt: 'desc' },
					include: { recordedBy: { select: { name: true } } },
				},
				refunds: { select: { amount: true, paymentId: true, reason: true } },
			},
		});

		if (!row) {
			return null;
		}

		const totals = paymentTotals(row.agreedPrice, row.payments, row.refunds);

		const payments: AdminPayment[] = row.payments.map((payment) => ({
			id: payment.id,
			amount: payment.amount,
			refundedAmount: payment.refundedAmount,
			method: payment.method,
			reference: payment.reference,
			note: payment.note,
			paidAt: payment.paidAt.toISOString(),
			createdAt: payment.createdAt.toISOString(),
			enrollmentId: row.id,
			studentName: row.user.name,
			studentEmail: row.user.email,
			admissionNo: row.admissionNo,
			programTitle: row.batch.program.title,
			batchName: row.batch.name,
			recordedByName: payment.recordedBy?.name ?? null,
		}));

		return {
			enrollmentId: row.id,
			admissionNo: row.admissionNo,
			studentName: row.user.name,
			programTitle: row.batch.program.title,
			batchName: row.batch.name,
			...totals,
			payments,
		};
	});

export const recordPayment = createServerFn({ method: 'POST' })
	.validator((input: unknown) => paymentSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();

		const enrollment = await db.enrollment.findUnique({
			where: { id: data.enrollmentId },
			select: {
				id: true,
				status: true,
				agreedPrice: true,
				discountAmount: true,
				payments: { select: { amount: true } },
				refunds: { select: { amount: true } },
			},
		});

		if (!enrollment) {
			throw new Error('That student enrolment no longer exists.');
		}

		if (enrollment.status !== 'active' && enrollment.status !== 'completed') {
			throw new Error(
				'Payments can only be recorded for active or completed enrolments.',
			);
		}

		const balance = enrollmentBalance({
			agreedPrice: enrollment.agreedPrice,
			discountAmount: enrollment.discountAmount,
			payments: enrollment.payments,
			refunds: enrollment.refunds,
		});

		if (data.amount > balance && !data.creditReason?.trim()) {
			throw new Error(
				`This amount exceeds the balance of ${balance}. Add a credit reason or refund the excess.`,
			);
		}

		const payment = await db.payment.create({
			data: {
				enrollmentId: data.enrollmentId,
				amount: data.amount,
				method: data.method,
				reference: data.reference.length ? data.reference : null,
				note:
					[
						data.note,
						data.creditReason?.trim()
							? `Overpayment reason: ${data.creditReason.trim()}`
							: '',
					]
						.filter(Boolean)
						.join('\n') || null,
				paidAt: new Date(`${data.paidAt}T00:00:00.000Z`),
				recordedById: session.user.id,
			},
			select: { id: true },
		});

		return { id: payment.id };
	});

export const refundPayment = createServerFn({ method: 'POST' })
	.validator((input: unknown) => refundSchema.parse(input))
	.handler(
		async ({ data }): Promise<{ id: string; refundedAmount: number }> => {
			const session = await ensureAdmin();

			const refund = await db.$transaction(async (tx) => {
				const payment = await tx.payment.findUnique({
					where: { id: data.paymentId },
					select: {
						id: true,
						enrollmentId: true,
						amount: true,
						refunds: { select: { amount: true } },
					},
				});

				if (!payment) {
					throw new Error('That payment no longer exists.');
				}

				const alreadyRefunded = payment.refunds.reduce(
					(sum, refund) => sum + refund.amount,
					0,
				);
				const remaining = remainingRefundable(payment.amount, payment.refunds);
				if (data.amount > remaining) {
					throw new Error(
						`Only ${remaining} is left to refund against this payment.`,
					);
				}

				const refund = await tx.refund.create({
					data: {
						enrollmentId: payment.enrollmentId,
						paymentId: payment.id,
						amount: data.amount,
						method: data.method,
						reason: data.reason,
						reference: data.reference.length ? data.reference : null,
						refundedById: session.user.id,
					},
					select: { id: true },
				});

				const refundedAmount = alreadyRefunded + data.amount;
				await tx.payment.update({
					where: { id: payment.id },
					data: { refundedAmount },
				});

				return { id: refund.id, refundedAmount };
			});

			await logAudit({
				actorId: session.user.id,
				action: 'payment.refunded',
				entityType: 'payment',
				entityId: data.paymentId,
				metadata: { amount: data.amount, reason: data.reason },
			});

			return refund;
		},
	);

/**
 * Same-day data-entry correction only. Older or already-refunded payments must
 * use `refundPayment` so the ledger stays intact.
 */
export const deletePayment = createServerFn({ method: 'POST' })
	.validator((input: unknown) => idSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();

		const payment = await db.payment.findUnique({
			where: { id: data.id },
			select: { createdAt: true, refundedAmount: true, amount: true },
		});

		if (!payment) {
			throw new Error('That payment no longer exists.');
		}

		const isSameDay =
			new Date(payment.createdAt).toDateString() === new Date().toDateString();
		if (!isSameDay || payment.refundedAmount > 0) {
			throw new Error('Use a refund instead — this payment cannot be deleted.');
		}

		const deleted = await db.payment.delete({
			where: { id: data.id },
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'payment.deleted',
			entityType: 'payment',
			entityId: data.id,
			metadata: { amount: payment.amount, correction: 'same-day' },
		});

		return deleted;
	});
