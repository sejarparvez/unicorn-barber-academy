import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import type { EnrollmentStatus } from '@/components/pages/enroll/types';
import { ensureSession } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { enrollmentBalance } from '@/lib/pricing';

export type MyEnrollment = {
	id: string;
	status: EnrollmentStatus;
	createdAt: string;
	admissionNo: string | null;
	programTitle: string;
	programSlug: string;
	batchName: string;
	batchSchedule: string;
	batchStartDate: string;
	batchEndDate: string | null;
};

export type MyEnrollmentDetail = {
	id: string;
	status: EnrollmentStatus;
	createdAt: string;
	decidedAt: string | null;
	admittedAt: string | null;
	admissionNo: string | null;
	programTitle: string;
	programSlug: string;
	batchName: string;
	batchSchedule: string;
	batchStartDate: string;
	batchEndDate: string | null;
	agreedPrice: number;
	discountAmount: number;
	totalPaid: number;
	totalRefunded: number;
	balance: number;
	events: {
		id: string;
		fromStatus: EnrollmentStatus | null;
		toStatus: EnrollmentStatus;
		reason: string | null;
		createdAt: string;
	}[];
};

export const getMyEnrollmentDetail = createServerFn({ method: 'GET' })
	.validator((input: unknown) =>
		z.object({ id: z.string().trim().min(1) }).parse(input),
	)
	.handler(async ({ data }): Promise<MyEnrollmentDetail | null> => {
		const session = await ensureSession();

		const row = await db.enrollment.findFirst({
			where: { id: data.id, userId: session.user.id },
			select: {
				id: true,
				status: true,
				createdAt: true,
				decidedAt: true,
				admittedAt: true,
				admissionNo: true,
				agreedPrice: true,
				discountAmount: true,
				batch: {
					select: {
						name: true,
						schedule: true,
						startDate: true,
						endDate: true,
						program: { select: { title: true, slug: true } },
					},
				},
				payments: { select: { amount: true } },
				refunds: { select: { amount: true } },
				events: {
					orderBy: { createdAt: 'asc' },
					select: {
						id: true,
						fromStatus: true,
						toStatus: true,
						reason: true,
						createdAt: true,
					},
				},
			},
		});

		if (!row) {
			return null;
		}

		return {
			id: row.id,
			status: row.status,
			createdAt: row.createdAt.toISOString(),
			decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
			admittedAt: row.admittedAt ? row.admittedAt.toISOString() : null,
			admissionNo: row.admissionNo,
			programTitle: row.batch.program.title,
			programSlug: row.batch.program.slug,
			batchName: row.batch.name,
			batchSchedule: row.batch.schedule,
			batchStartDate: row.batch.startDate.toISOString(),
			batchEndDate: row.batch.endDate ? row.batch.endDate.toISOString() : null,
			agreedPrice: row.agreedPrice,
			discountAmount: row.discountAmount,
			totalPaid: row.payments.reduce((sum, payment) => sum + payment.amount, 0),
			totalRefunded: row.refunds.reduce(
				(sum, refund) => sum + refund.amount,
				0,
			),
			balance: enrollmentBalance({
				agreedPrice: row.agreedPrice,
				discountAmount: row.discountAmount,
				payments: row.payments,
				refunds: row.refunds,
			}),
			events: row.events.map((event) => ({
				id: event.id,
				fromStatus: event.fromStatus,
				toStatus: event.toStatus,
				reason: event.reason,
				createdAt: event.createdAt.toISOString(),
			})),
		};
	});

export const withdrawMyEnrollment = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			id: z.string().trim().min(1),
			reason: z
				.string()
				.trim()
				.min(10, 'Tell us why you are withdrawing.')
				.max(500),
		}),
	)
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureSession();

		const enrollment = await db.enrollment.findFirst({
			where: { id: data.id, userId: session.user.id },
			select: { id: true, status: true },
		});
		if (!enrollment) {
			throw new Error('Application not found.');
		}
		if (enrollment.status !== 'applied' && enrollment.status !== 'waitlisted') {
			throw new Error('You can only withdraw a pending application.');
		}

		await db.$transaction(async (tx) => {
			await tx.enrollmentEvent.create({
				data: {
					enrollmentId: enrollment.id,
					fromStatus: enrollment.status,
					toStatus: 'withdrawn',
					reason: data.reason,
				},
			});
			await tx.enrollment.update({
				where: { id: enrollment.id },
				data: { status: 'withdrawn' },
			});
		});

		return { id: enrollment.id };
	});

export const getMyEnrollments = createServerFn({ method: 'GET' }).handler(
	async (): Promise<MyEnrollment[]> => {
		const session = await ensureSession();

		const rows = await db.enrollment.findMany({
			where: { userId: session.user.id },
			orderBy: { createdAt: 'desc' },
			include: {
				batch: {
					include: {
						program: { select: { title: true, slug: true } },
					},
				},
			},
		});

		return rows.map((row) => ({
			id: row.id,
			status: row.status,
			createdAt: row.createdAt.toISOString(),
			admissionNo: row.admissionNo,
			programTitle: row.batch.program.title,
			programSlug: row.batch.program.slug,
			batchName: row.batch.name,
			batchSchedule: row.batch.schedule,
			batchStartDate: row.batch.startDate.toISOString(),
			batchEndDate: row.batch.endDate ? row.batch.endDate.toISOString() : null,
		}));
	},
);
