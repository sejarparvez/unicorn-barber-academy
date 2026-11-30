import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import type { EnrollmentStatus } from '@/components/pages/enroll/types';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { enrollmentBalance } from '@/lib/pricing';
import { SITE } from '@/lib/site';
import { logAudit } from '@/server/audit';
import { escapeHtml, sendMail } from '@/server/mail';
import type { Prisma } from '../../../prisma/generated/prisma/client';
import { assertValidTransition } from '../enrollment-transitions';
import { toDomainError } from '../errors';
import { withTransactionRetry } from '../unique-retry';

export const ENROLLMENT_STATUSES = [
	'applied',
	'waitlisted',
	'rejected',
	'active',
	'completed',
	'withdrawn',
] as const;

const APPLICATION_INCLUDE = {
	user: { select: { name: true, email: true } },
	batch: {
		include: {
			program: { select: { id: true, title: true, slug: true } },
		},
	},
} as const satisfies Prisma.EnrollmentInclude;

type ApplicationRow = Prisma.EnrollmentGetPayload<{
	include: typeof APPLICATION_INCLUDE;
}>;

/** The full admission form, as captured from the student. */
export type AdminApplication = {
	id: string;
	status: EnrollmentStatus;
	createdAt: string;
	decidedAt: string | null;
	agreedPrice: number;
	discountAmount: number;
	admissionNo: string | null;
	admittedAt: string | null;
	studentName: string;
	studentEmail: string;
	// 1. Student information
	fullName: string;
	fatherName: string;
	motherName: string;
	dateOfBirth: string;
	nationality: string;
	gender: string;
	nidNumber: string;
	// 2. Contact information
	phone: string;
	whatsapp: string | null;
	presentAddress: string;
	permanentAddress: string;
	// 3. Emergency contact
	emergencyName: string;
	emergencyRelation: string;
	emergencyMobile: string;
	emergencyAddress: string | null;
	// 4. Education & previous experience
	education: string;
	hasBarberingExperience: boolean;
	barberingExperienceDuration: string | null;
	hasPreviousTraining: boolean;
	previousTrainingInstitution: string | null;
	goal: string;
	// Program & batch
	programTitle: string;
	programSlug: string;
	programId: string;
	batchId: string;
	batchName: string;
	batchStartDate: string;
	batchSchedule: string;
};

function toApplication(row: ApplicationRow): AdminApplication {
	return {
		id: row.id,
		status: row.status,
		createdAt: row.createdAt.toISOString(),
		decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
		agreedPrice: row.agreedPrice,
		discountAmount: row.discountAmount,
		admissionNo: row.admissionNo,
		admittedAt: row.admittedAt ? row.admittedAt.toISOString() : null,
		studentName: row.user.name,
		studentEmail: row.user.email,
		fullName: row.fullName,
		fatherName: row.fatherName,
		motherName: row.motherName,
		dateOfBirth: row.dateOfBirth.toISOString(),
		nationality: row.nationality,
		gender: row.gender,
		nidNumber: row.nidNumber,
		phone: row.phone,
		whatsapp: row.whatsapp,
		presentAddress: row.presentAddress,
		permanentAddress: row.permanentAddress,
		emergencyName: row.emergencyName,
		emergencyRelation: row.emergencyRelation,
		emergencyMobile: row.emergencyMobile,
		emergencyAddress: row.emergencyAddress,
		education: row.education,
		hasBarberingExperience: row.hasBarberingExperience,
		barberingExperienceDuration: row.barberingExperienceDuration,
		hasPreviousTraining: row.hasPreviousTraining,
		previousTrainingInstitution: row.previousTrainingInstitution,
		goal: row.goal,
		programTitle: row.batch.program.title,
		programSlug: row.batch.program.slug,
		programId: row.batch.programId,
		batchId: row.batchId,
		batchName: row.batch.name,
		batchStartDate: row.batch.startDate.toISOString(),
		batchSchedule: row.batch.schedule,
	};
}

export const getAdminApplications = createServerFn({ method: 'GET' }).handler(
	async (): Promise<AdminApplication[]> => {
		await ensureAdmin();

		const rows = await db.enrollment.findMany({
			orderBy: { createdAt: 'desc' },
			include: APPLICATION_INCLUDE,
		});

		return rows.map(toApplication);
	},
);

type StatusChangeResult = {
	id: string;
	status: EnrollmentStatus;
	admissionNo: string | null;
	studentEmail: string;
	studentName: string;
	changed: boolean;
	promoted: {
		id: string;
		email: string;
		name: string;
		admissionNo: string;
	} | null;
};

const idSchema = z.object({ id: z.string().trim().min(1) });

export const getAdminApplication = createServerFn({ method: 'GET' })
	.validator((input: unknown) => idSchema.parse(input))
	.handler(async ({ data }): Promise<AdminApplication | null> => {
		await ensureAdmin();

		const row = await db.enrollment.findUnique({
			where: { id: data.id },
			include: APPLICATION_INCLUDE,
		});

		return row ? toApplication(row) : null;
	});

/** Admission numbers look like `UBTA-2026-0001`, unique per year. */
async function generateAdmissionNo(tx: Prisma.TransactionClient) {
	const year = new Date().getFullYear();
	const prefix = `UBTA-${year}-`;
	const last = await tx.enrollment.findFirst({
		where: { admissionNo: { startsWith: prefix } },
		orderBy: { createdAt: 'desc' },
		select: { admissionNo: true },
	});

	const next = last?.admissionNo
		? Number.parseInt(last.admissionNo.slice(prefix.length), 10) + 1
		: 1;

	return `${prefix}${String(next).padStart(4, '0')}`;
}

const setStatusSchema = z
	.object({
		id: z.string().trim().min(1),
		status: z.enum(ENROLLMENT_STATUSES),
		reason: z.string().trim().max(500).optional(),
	})
	.superRefine((value, context) => {
		if (
			(value.status === 'rejected' || value.status === 'withdrawn') &&
			(value.reason?.trim().length ?? 0) < 10
		) {
			context.addIssue({
				code: 'custom',
				path: ['reason'],
				message: 'Give a reason of at least 10 characters.',
			});
		}
	});

export const setEnrollmentStatus = createServerFn({ method: 'POST' })
	.validator((input: unknown) => setStatusSchema.parse(input))
	.handler(
		async ({
			data,
		}): Promise<{
			id: string;
			status: EnrollmentStatus;
			admissionNo: string | null;
		}> => {
			const session = await ensureAdmin();

			let result: StatusChangeResult;
			try {
				result = await withTransactionRetry(() =>
					db.$transaction(
						async (tx) => {
							const enrollment = await tx.enrollment.findUnique({
								where: { id: data.id },
								select: {
									id: true,
									batchId: true,
									admissionNo: true,
									status: true,
									user: { select: { name: true, email: true } },
								},
							});

							if (!enrollment) {
								throw new Error('Application not found.');
							}

							assertValidTransition(enrollment.status, data.status);

							if (data.status === 'active') {
								const [batch, activeCount] = await Promise.all([
									tx.batch.findUnique({
										where: { id: enrollment.batchId },
										select: { capacity: true, status: true },
									}),
									tx.enrollment.count({
										where: {
											batchId: enrollment.batchId,
											status: 'active',
											id: { not: enrollment.id },
										},
									}),
								]);

								if (
									!batch ||
									(batch.status !== 'upcoming' && batch.status !== 'running')
								) {
									throw new Error('This batch is not accepting students.');
								}

								if (activeCount >= batch.capacity) {
									throw new Error('This batch is already full.');
								}
							}

							// Assign an admission number the first time an application is approved.
							const assignAdmission =
								data.status === 'active' && !enrollment.admissionNo;
							const admissionNo = assignAdmission
								? await generateAdmissionNo(tx)
								: enrollment.admissionNo;

							const isDecision =
								(enrollment.status === 'applied' ||
									enrollment.status === 'waitlisted') &&
								(data.status === 'active' ||
									data.status === 'rejected' ||
									data.status === 'waitlisted');

							if (enrollment.status !== data.status) {
								await tx.enrollmentEvent.create({
									data: {
										enrollmentId: enrollment.id,
										fromStatus: enrollment.status,
										toStatus: data.status,
										reason: data.reason?.trim() || null,
										actorId: session.user.id,
									},
								});
							}

							await tx.enrollment.update({
								where: { id: data.id },
								data: {
									status: data.status,
									...(isDecision
										? { decidedAt: new Date(), decidedById: session.user.id }
										: {}),
									admissionNo,
									...(assignAdmission ? { admittedAt: new Date() } : {}),
								},
							});

							let promoted: StatusChangeResult['promoted'] = null;
							if (enrollment.status === 'active' && data.status !== 'active') {
								const [batch, activeCount, next] = await Promise.all([
									tx.batch.findUnique({
										where: { id: enrollment.batchId },
										select: { capacity: true, status: true },
									}),
									tx.enrollment.count({
										where: { batchId: enrollment.batchId, status: 'active' },
									}),
									tx.enrollment.findFirst({
										where: {
											batchId: enrollment.batchId,
											status: 'waitlisted',
										},
										orderBy: { createdAt: 'asc' },
										select: {
											id: true,
											admissionNo: true,
											user: { select: { name: true, email: true } },
										},
									}),
								]);

								const batchOpen =
									batch &&
									(batch.status === 'upcoming' || batch.status === 'running');
								if (batchOpen && next && activeCount < batch.capacity) {
									const promotedNo =
										next.admissionNo ?? (await generateAdmissionNo(tx));

									await tx.enrollment.update({
										where: { id: next.id },
										data: {
											status: 'active',
											admissionNo: promotedNo,
											decidedAt: new Date(),
											decidedById: session.user.id,
											admittedAt: new Date(),
										},
									});
									await tx.enrollmentEvent.create({
										data: {
											enrollmentId: next.id,
											fromStatus: 'waitlisted',
											toStatus: 'active',
											reason: 'Auto-promoted from waitlist',
											actorId: session.user.id,
										},
									});

									promoted = {
										id: next.id,
										email: next.user.email,
										name: next.user.name,
										admissionNo: promotedNo,
									};
								}
							}

							return {
								id: data.id,
								status: data.status,
								admissionNo,
								studentEmail: enrollment.user.email,
								studentName: enrollment.user.name,
								changed: enrollment.status !== data.status,
								promoted,
							};
						},
						{ isolationLevel: 'Serializable' },
					),
				);
			} catch (error) {
				throw toDomainError(error, 'Could not update the application.');
			}

			await logAudit({
				actorId: session.user.id,
				action: `enrollment.status.${data.status}`,
				entityType: 'enrollment',
				entityId: data.id,
				metadata: { reason: data.reason ?? null },
			});

			if (result.promoted) {
				await logAudit({
					actorId: session.user.id,
					action: 'enrollment.promoted',
					entityType: 'enrollment',
					entityId: result.promoted.id,
					metadata: {
						source: 'waitlist',
						admissionNo: result.promoted.admissionNo,
					},
				});
				const sent = await sendMail({
					to: result.promoted.email,
					subject: `You're in — your application has been accepted | Unicorn Barber Training Academy`,
					html: [
						`<p>Hi ${escapeHtml(result.promoted.name)},</p>`,
						'<p>A place has opened up and you have been promoted from the waitlist. Your application is now <strong>active</strong>.</p>',
						`<p>Admission number: <strong>${escapeHtml(result.promoted.admissionNo)}</strong></p>`,
						`<p><a href="${SITE.url}/dashboard/my-programs">View your programs and next steps</a></p>`,
					].join(''),
				});
				if (!sent) {
					console.error(
						`[enrollments] Could not notify promoted student ${result.promoted.email}.`,
					);
				}
			}

			const decisionLabels = {
				active: 'accepted',
				rejected: 'not accepted',
				waitlisted: 'waitlisted',
			} as const;

			if (
				result.changed &&
				data.status in decisionLabels &&
				result.studentEmail
			) {
				const decision =
					decisionLabels[data.status as keyof typeof decisionLabels];
				const sent = await sendMail({
					to: result.studentEmail,
					subject: `Your application has been ${decision} | Unicorn Barber Training Academy`,
					html: [
						`<p>Hello ${escapeHtml(result.studentName)},</p>`,
						`<p>Your application for admission has been <strong>${decision}</strong>.</p>`,
						data.reason?.trim()
							? `<p><strong>Reason:</strong> ${escapeHtml(data.reason.trim())}</p>`
							: '',
						`<p><a href="${SITE.url}/dashboard/my-programs">View your programs and next steps</a></p>`,
						'<p>Unicorn Barber Training Academy, Banasree, Dhaka</p>',
					].join(''),
				});
				if (!sent) {
					console.error(
						`[enrollments] Could not notify ${result.studentEmail} about ${data.status}.`,
					);
				}
			}

			return {
				id: result.id,
				status: result.status,
				admissionNo: result.admissionNo,
			};
		},
	);

/** Explicit fallback for promoting the next waitlisted applicant in a batch. */
export const promoteNextWaitlisted = createServerFn({ method: 'POST' })
	.validator((input: unknown) =>
		z.object({ batchId: z.string().trim().min(1) }).parse(input),
	)
	.handler(
		async ({ data }): Promise<{ id: string; admissionNo: string } | null> => {
			const session = await ensureAdmin();

			try {
				return await withTransactionRetry(() =>
					db.$transaction(
						async (tx) => {
							const [batch, activeCount, next] = await Promise.all([
								tx.batch.findUnique({
									where: { id: data.batchId },
									select: { capacity: true, status: true },
								}),
								tx.enrollment.count({
									where: { batchId: data.batchId, status: 'active' },
								}),
								tx.enrollment.findFirst({
									where: { batchId: data.batchId, status: 'waitlisted' },
									orderBy: { createdAt: 'asc' },
									select: { id: true, admissionNo: true },
								}),
							]);

							if (
								!batch ||
								(batch.status !== 'upcoming' && batch.status !== 'running') ||
								!next ||
								activeCount >= batch.capacity
							) {
								return null;
							}

							const admissionNo =
								next.admissionNo ?? (await generateAdmissionNo(tx));
							await tx.enrollment.update({
								where: { id: next.id },
								data: {
									status: 'active',
									admissionNo,
									decidedAt: new Date(),
									decidedById: session.user.id,
									admittedAt: new Date(),
								},
							});
							await tx.enrollmentEvent.create({
								data: {
									enrollmentId: next.id,
									fromStatus: 'waitlisted',
									toStatus: 'active',
									reason: 'Manually promoted from waitlist',
									actorId: session.user.id,
								},
							});

							return { id: next.id, admissionNo };
						},
						{ isolationLevel: 'Serializable' },
					),
				);
			} catch (error) {
				throw toDomainError(error, 'Could not promote the next applicant.');
			}
		},
	);

export type AdminStudent = {
	id: string;
	name: string;
	email: string;
	image: string | null;
	createdAt: string;
	enrollmentCount: number;
	activePrograms: string[];
};

export type AdminStudentProfile = {
	id: string;
	name: string;
	email: string;
	image: string | null;
	createdAt: string;
	enrollments: {
		id: string;
		status: EnrollmentStatus;
		createdAt: string;
		admissionNo: string | null;
		agreedPrice: number;
		discountAmount: number;
		programTitle: string;
		batchName: string;
		totalPaid: number;
		totalRefunded: number;
		balance: number;
		certificateNo: string | null;
	}[];
	notes: {
		id: string;
		body: string;
		authorName: string | null;
		createdAt: string;
	}[];
	events: {
		id: string;
		fromStatus: EnrollmentStatus | null;
		toStatus: EnrollmentStatus;
		reason: string | null;
		actorName: string | null;
		createdAt: string;
	}[];
	enquiries: { id: string; subject: string; createdAt: string }[];
};

export const getAdminStudentProfile = createServerFn({ method: 'GET' })
	.validator((input: unknown) => idSchema.parse(input))
	.handler(async ({ data }): Promise<AdminStudentProfile | null> => {
		await ensureAdmin();

		const user = await db.user.findUnique({
			where: { id: data.id },
			select: {
				id: true,
				name: true,
				email: true,
				image: true,
				createdAt: true,
				enrollments: {
					orderBy: { createdAt: 'desc' },
					select: {
						id: true,
						status: true,
						createdAt: true,
						admissionNo: true,
						agreedPrice: true,
						discountAmount: true,
						batch: {
							select: { name: true, program: { select: { title: true } } },
						},
						payments: { select: { amount: true } },
						refunds: { select: { amount: true } },
						certificates: {
							where: { isCurrent: true },
							select: { certificateNo: true },
						},
					},
				},
			},
		});

		if (!user) {
			return null;
		}

		const [notes, events, enquiries] = await Promise.all([
			db.enrollmentNote.findMany({
				where: { enrollment: { userId: user.id } },
				orderBy: { createdAt: 'desc' },
				take: 30,
				select: {
					id: true,
					body: true,
					createdAt: true,
					author: { select: { name: true } },
				},
			}),
			db.enrollmentEvent.findMany({
				where: { enrollment: { userId: user.id } },
				orderBy: { createdAt: 'desc' },
				take: 50,
				select: {
					id: true,
					fromStatus: true,
					toStatus: true,
					reason: true,
					createdAt: true,
					actor: { select: { name: true } },
				},
			}),
			db.enquiry.findMany({
				where: { email: { equals: user.email, mode: 'insensitive' } },
				orderBy: { createdAt: 'desc' },
				take: 10,
				select: { id: true, interest: true, createdAt: true },
			}),
		]);

		return {
			id: user.id,
			name: user.name,
			email: user.email,
			image: user.image,
			createdAt: user.createdAt.toISOString(),
			enrollments: user.enrollments.map((enrollment) => ({
				id: enrollment.id,
				status: enrollment.status,
				createdAt: enrollment.createdAt.toISOString(),
				admissionNo: enrollment.admissionNo,
				agreedPrice: enrollment.agreedPrice,
				discountAmount: enrollment.discountAmount,
				programTitle: enrollment.batch.program.title,
				batchName: enrollment.batch.name,
				totalPaid: enrollment.payments.reduce(
					(sum, payment) => sum + payment.amount,
					0,
				),
				totalRefunded: enrollment.refunds.reduce(
					(sum, refund) => sum + refund.amount,
					0,
				),
				balance: enrollmentBalance({
					agreedPrice: enrollment.agreedPrice,
					discountAmount: enrollment.discountAmount,
					payments: enrollment.payments,
					refunds: enrollment.refunds,
				}),
				certificateNo: enrollment.certificates[0]?.certificateNo ?? null,
			})),
			notes: notes.map((note) => ({
				id: note.id,
				body: note.body,
				authorName: note.author?.name ?? null,
				createdAt: note.createdAt.toISOString(),
			})),
			events: events.map((event) => ({
				id: event.id,
				fromStatus: event.fromStatus,
				toStatus: event.toStatus,
				reason: event.reason,
				actorName: event.actor?.name ?? null,
				createdAt: event.createdAt.toISOString(),
			})),
			enquiries: enquiries.map((enquiry) => ({
				id: enquiry.id,
				subject: enquiry.interest,
				createdAt: enquiry.createdAt.toISOString(),
			})),
		};
	});

export const getAdminStudents = createServerFn({ method: 'GET' }).handler(
	async (): Promise<AdminStudent[]> => {
		await ensureAdmin();

		const rows = await db.user.findMany({
			where: { role: { not: 'admin' } },
			orderBy: { createdAt: 'desc' },
			select: {
				id: true,
				name: true,
				email: true,
				image: true,
				createdAt: true,
				enrollments: {
					select: {
						status: true,
						batch: {
							select: { program: { select: { title: true } } },
						},
					},
				},
			},
		});

		return rows.map((row) => {
			const activePrograms = [
				...new Set(
					row.enrollments
						.filter((enrollment) => enrollment.status === 'active')
						.map((enrollment) => enrollment.batch.program.title),
				),
			];

			return {
				id: row.id,
				name: row.name,
				email: row.email,
				image: row.image,
				createdAt: row.createdAt.toISOString(),
				enrollmentCount: row.enrollments.length,
				activePrograms,
			};
		});
	},
);
