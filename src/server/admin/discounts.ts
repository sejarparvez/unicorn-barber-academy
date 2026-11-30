import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { discountAmountFor, enrollmentBalance } from '@/lib/pricing';
import { SITE } from '@/lib/site';
import { logAudit } from '@/server/audit';
import { escapeHtml, sendMail } from '@/server/mail';
import { toDomainError } from '../errors';
import { withTransactionRetry } from '../unique-retry';

export type DiscountGrantView = {
	id: string;
	type: 'fixed' | 'percent';
	value: number;
	amount: number;
	reason: string;
	grantedAt: string;
	grantedByName: string | null;
	superseded: boolean;
	revoked: boolean;
};

const mutableStatuses = ['applied', 'waitlisted', 'active'] as const;

type DiscountResult = {
	grantId: string;
	amount: number;
	payable: number;
	balance: number;
	email: string;
	name: string;
	status: string;
};

const enrollmentIdSchema = z.object({ enrollmentId: z.string().trim().min(1) });

const grantSchema = z.object({
	enrollmentId: z.string().trim().min(1),
	type: z.enum(['fixed', 'percent']),
	value: z.number().int().min(1, 'Enter a value greater than zero.'),
	reason: z
		.string()
		.trim()
		.min(10, 'Give a reason of at least 10 characters.')
		.max(500),
	templateId: z.string().trim().min(1).optional(),
});

const revokeSchema = z.object({
	enrollmentId: z.string().trim().min(1),
	reason: z.string().trim().min(10, 'Give a reason of at least 10 characters.'),
});

type DbClient = Pick<typeof db, 'enrollment'>;

async function assertMutable(enrollmentId: string, client: DbClient = db) {
	const enrollment = await client.enrollment.findUnique({
		where: { id: enrollmentId },
		select: {
			id: true,
			status: true,
			agreedPrice: true,
			currentGrantId: true,
			certificates: {
				where: { isCurrent: true },
				select: { id: true },
			},
			user: { select: { email: true, name: true } },
		},
	});

	if (!enrollment) {
		throw new Error('That enrolment no longer exists.');
	}
	if (
		!mutableStatuses.includes(
			enrollment.status as (typeof mutableStatuses)[number],
		)
	) {
		throw new Error('Discounts cannot be changed for this application status.');
	}
	if (enrollment.certificates.length > 0) {
		throw new Error(
			'A certificate has already been issued for this enrolment.',
		);
	}
	return enrollment;
}

export const getDiscountGrants = createServerFn({ method: 'GET' })
	.validator((input: unknown) => enrollmentIdSchema.parse(input))
	.handler(async ({ data }): Promise<DiscountGrantView[]> => {
		await ensureAdmin();

		const rows = await db.discountGrant.findMany({
			where: { enrollmentId: data.enrollmentId },
			orderBy: { grantedAt: 'desc' },
			select: {
				id: true,
				type: true,
				value: true,
				amount: true,
				reason: true,
				grantedAt: true,
				supersededById: true,
				revokedAt: true,
				grantedBy: { select: { name: true } },
			},
		});

		return rows.map((row) => ({
			id: row.id,
			type: row.type,
			value: row.value,
			amount: row.amount,
			reason: row.reason,
			grantedAt: row.grantedAt.toISOString(),
			grantedByName: row.grantedBy?.name ?? null,
			superseded: row.supersededById !== null,
			revoked: row.revokedAt !== null,
		}));
	});

export const getDiscountTemplates = createServerFn({ method: 'GET' }).handler(
	async () => {
		await ensureAdmin();
		return db.discountTemplate.findMany({
			where: { active: true },
			orderBy: { name: 'asc' },
			select: { id: true, name: true, type: true, value: true },
		});
	},
);

export const createDiscountTemplate = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			name: z.string().trim().min(2).max(60),
			type: z.enum(['fixed', 'percent']),
			value: z.number().int().min(1),
		}),
	)
	.handler(async ({ data }) => {
		await ensureAdmin();
		if (data.type === 'percent' && data.value > 10000) {
			throw new Error('A percentage discount cannot exceed 100%.');
		}
		return db.discountTemplate.create({
			data,
			select: { id: true, name: true, type: true, value: true },
		});
	});

export const grantDiscount = createServerFn({ method: 'POST' })
	.validator((input: unknown) => grantSchema.parse(input))
	.handler(
		async ({
			data,
		}): Promise<{
			grantId: string;
			amount: number;
			payable: number;
			balance: number;
		}> => {
			const session = await ensureAdmin();

			let result: DiscountResult;
			try {
				result = await withTransactionRetry(() =>
					db.$transaction(
						async (tx) => {
							const enrollment = await assertMutable(data.enrollmentId, tx);
							if (data.type === 'percent' && data.value > 10000) {
								throw new Error('A percentage discount cannot exceed 100%.');
							}
							if (
								data.type === 'fixed' &&
								data.value > enrollment.agreedPrice
							) {
								throw new Error(
									'A fixed discount cannot exceed the agreed fee.',
								);
							}

							const amount = discountAmountFor({
								type: data.type,
								value: data.value,
								agreedPrice: enrollment.agreedPrice,
							});
							if (amount <= 0) {
								throw new Error('That discount has no effect.');
							}

							const grant = await tx.discountGrant.create({
								data: {
									enrollmentId: enrollment.id,
									type: data.type,
									value: data.value,
									amount,
									reason: data.reason,
									templateId: data.templateId,
									grantedById: session.user.id,
								},
								select: { id: true },
							});

							if (enrollment.currentGrantId) {
								await tx.discountGrant.update({
									where: { id: enrollment.currentGrantId },
									data: { supersededById: grant.id },
								});
							}

							await tx.enrollment.update({
								where: { id: enrollment.id },
								data: {
									discountAmount: amount,
									currentGrantId: grant.id,
								},
							});

							const totals = await tx.enrollment.findUnique({
								where: { id: enrollment.id },
								select: {
									agreedPrice: true,
									discountAmount: true,
									payments: { select: { amount: true } },
									refunds: { select: { amount: true } },
								},
							});
							const balance = totals
								? enrollmentBalance({
										agreedPrice: totals.agreedPrice,
										discountAmount: totals.discountAmount,
										payments: totals.payments,
										refunds: totals.refunds,
									})
								: 0;

							return {
								grantId: grant.id,
								amount,
								payable: Math.max(enrollment.agreedPrice - amount, 0),
								balance,
								email: enrollment.user.email,
								name: enrollment.user.name,
								status: enrollment.status,
							};
						},
						{ isolationLevel: 'Serializable' },
					),
				);
			} catch (error) {
				throw toDomainError(error, 'Could not grant the discount.');
			}

			await logAudit({
				actorId: session.user.id,
				action: 'discount.granted',
				entityType: 'enrollment',
				entityId: data.enrollmentId,
				metadata: {
					type: data.type,
					value: data.value,
					amount: result.amount,
					reason: data.reason,
				},
			});

			if (result.status === 'active') {
				await notifyDiscountChange(
					result.email,
					result.name,
					'granted',
					result.balance,
				);
			}

			return {
				grantId: result.grantId,
				amount: result.amount,
				payable: result.payable,
				balance: result.balance,
			};
		},
	);

export const revokeDiscount = createServerFn({ method: 'POST' })
	.validator((input: unknown) => revokeSchema.parse(input))
	.handler(async ({ data }): Promise<{ balance: number }> => {
		const session = await ensureAdmin();

		let result: {
			balance: number;
			email: string;
			name: string;
			status: string;
		};
		try {
			result = await withTransactionRetry(() =>
				db.$transaction(
					async (tx) => {
						const enrollment = await assertMutable(data.enrollmentId);
						if (!enrollment.currentGrantId) {
							throw new Error('This enrolment has no active discount.');
						}

						await tx.discountGrant.update({
							where: { id: enrollment.currentGrantId },
							data: {
								revokedAt: new Date(),
								revokedById: session.user.id,
							},
						});

						await tx.enrollment.update({
							where: { id: enrollment.id },
							data: { discountAmount: 0, currentGrantId: null },
						});

						const totals = await tx.enrollment.findUnique({
							where: { id: enrollment.id },
							select: {
								agreedPrice: true,
								payments: { select: { amount: true } },
								refunds: { select: { amount: true } },
							},
						});
						const balance = totals
							? enrollmentBalance({
									agreedPrice: totals.agreedPrice,
									payments: totals.payments,
									refunds: totals.refunds,
								})
							: 0;

						return {
							balance,
							email: enrollment.user.email,
							name: enrollment.user.name,
							status: enrollment.status,
						};
					},
					{ isolationLevel: 'Serializable' },
				),
			);
		} catch (error) {
			throw toDomainError(error, 'Could not revoke the discount.');
		}

		await logAudit({
			actorId: session.user.id,
			action: 'discount.revoked',
			entityType: 'enrollment',
			entityId: data.enrollmentId,
			metadata: { reason: data.reason },
		});

		if (result.status === 'active') {
			await notifyDiscountChange(
				result.email,
				result.name,
				'revoked',
				result.balance,
			);
		}

		return { balance: result.balance };
	});

/** Best-effort notice when a discount changes an active student's balance. */
export async function notifyDiscountChange(
	email: string,
	name: string,
	action: 'granted' | 'revoked',
	balance: number,
): Promise<void> {
	const sent = await sendMail({
		to: email,
		subject: `Your fee has been updated | ${SITE.name}`,
		html: [
			`<p>Hi ${escapeHtml(name)},</p>`,
			`<p>A discount was ${action} on your enrolment. Your current balance is <strong>${balance}</strong> BDT.</p>`,
			`<p><a href="${SITE.url}/dashboard/my-payments">View your payments</a></p>`,
		].join(''),
	});
	if (!sent) {
		console.error(
			`[discounts] Could not notify ${email} about a ${action} discount.`,
		);
	}
}
