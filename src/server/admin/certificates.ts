import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { enrollmentBalance } from '@/lib/pricing';
import { formatTaka } from '@/lib/utils';
import { logAudit } from '@/server/audit';
import { toDomainError } from '../errors';
import { withTransactionRetry, withUniqueRetry } from '../unique-retry';

export type AdminCertificate = {
	id: string;
	certificateNo: string;
	issuedAt: string;
	revokedAt: string | null;
	studentName: string;
	studentEmail: string;
	admissionNo: string | null;
	programTitle: string;
	batchName: string;
	issuedByName: string | null;
	isCurrent: boolean;
	archivedAt: string | null;
	reissueCount: number;
};

export type CertificateCandidate = {
	enrollmentId: string;
	studentName: string;
	studentEmail: string;
	admissionNo: string | null;
	programTitle: string;
	batchName: string;
	completedAt: string | null;
	balance: number;
};

export const getAdminCertificates = createServerFn({ method: 'GET' }).handler(
	async (): Promise<AdminCertificate[]> => {
		await ensureAdmin();

		const rows = await db.certificate.findMany({
			orderBy: { issuedAt: 'desc' },
			include: {
				issuedBy: { select: { name: true } },
				enrollment: {
					select: {
						admissionNo: true,
						fullName: true,
						user: { select: { name: true, email: true } },
						batch: {
							select: { name: true, program: { select: { title: true } } },
						},
					},
				},
			},
		});

		return rows.map((row) => ({
			id: row.id,
			certificateNo: row.certificateNo,
			issuedAt: row.issuedAt.toISOString(),
			revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
			studentName: row.enrollment.fullName,
			studentEmail: row.enrollment.user.email,
			admissionNo: row.enrollment.admissionNo,
			programTitle: row.enrollment.batch.program.title,
			batchName: row.enrollment.batch.name,
			issuedByName: row.issuedBy?.name ?? null,
			isCurrent: row.isCurrent,
			archivedAt: row.archivedAt ? row.archivedAt.toISOString() : null,
			reissueCount: row.reissueCount,
		}));
	},
);

/** Completed students who do not have a certificate yet. */
export const getCertificateCandidates = createServerFn({
	method: 'GET',
}).handler(async (): Promise<CertificateCandidate[]> => {
	await ensureAdmin();

	const rows = await db.enrollment.findMany({
		where: {
			status: 'completed',
			certificates: { none: { isCurrent: true } },
		},
		orderBy: [{ decidedAt: 'desc' }, { createdAt: 'desc' }],
		select: {
			id: true,
			admissionNo: true,
			decidedAt: true,
			fullName: true,
			agreedPrice: true,
			discountAmount: true,
			user: { select: { name: true, email: true } },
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
		return {
			enrollmentId: row.id,
			studentName: row.fullName,
			studentEmail: row.user.email,
			admissionNo: row.admissionNo,
			programTitle: row.batch.program.title,
			batchName: row.batch.name,
			completedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
			balance: enrollmentBalance({
				agreedPrice: row.agreedPrice,
				discountAmount: row.discountAmount,
				payments: row.payments,
				refunds: row.refunds,
			}),
		};
	});
});

/** Certificate numbers look like `UBTA-CERT-2026-0001`, unique per year. */
async function generateCertificateNo() {
	const year = new Date().getFullYear();
	const prefix = `UBTA-CERT-${year}-`;
	const last = await db.certificate.findFirst({
		where: { certificateNo: { startsWith: prefix } },
		orderBy: { createdAt: 'desc' },
		select: { certificateNo: true },
	});

	const next = last?.certificateNo
		? Number.parseInt(last.certificateNo.slice(prefix.length), 10) + 1
		: 1;

	return `${prefix}${String(next).padStart(4, '0')}`;
}

const issueSchema = z.object({
	enrollmentId: z.string().trim().min(1),
	overrideOutstanding: z.boolean().optional().default(false),
});

export const issueCertificate = createServerFn({ method: 'POST' })
	.validator((input: unknown) => issueSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string; certificateNo: string }> => {
		const session = await ensureAdmin();

		const enrollment = await db.enrollment.findUnique({
			where: { id: data.enrollmentId },
			select: {
				id: true,
				status: true,
				agreedPrice: true,
				discountAmount: true,
				certificates: {
					where: { isCurrent: true },
					select: { id: true },
				},
				batch: {
					select: {
						hidden: true,
						program: { select: { hidden: true } },
					},
				},
				payments: { select: { amount: true } },
				refunds: { select: { amount: true } },
			},
		});

		if (!enrollment) {
			throw new Error('That enrolment no longer exists.');
		}

		if (enrollment.status !== 'completed') {
			throw new Error(
				'Only students who have completed the program can receive a certificate.',
			);
		}

		if (enrollment.certificates.length > 0) {
			throw new Error('This student already has a current certificate.');
		}

		if (enrollment.batch.hidden || enrollment.batch.program.hidden) {
			throw new Error('This program or batch is archived.');
		}

		const balance = enrollmentBalance({
			agreedPrice: enrollment.agreedPrice,
			discountAmount: enrollment.discountAmount,
			payments: enrollment.payments,
			refunds: enrollment.refunds,
		});
		if (balance > 0 && !data.overrideOutstanding) {
			throw new Error(
				`This student still owes ${formatTaka(balance)}. Settle the balance or use the override.`,
			);
		}

		let certificate: { id: string; certificateNo: string };
		try {
			certificate = await withUniqueRetry(
				generateCertificateNo,
				(certificateNo) =>
					db.certificate.create({
						data: {
							enrollmentId: enrollment.id,
							certificateNo,
							issuedById: session.user.id,
						},
						select: { id: true, certificateNo: true },
					}),
			);
		} catch (error) {
			throw toDomainError(error, 'Could not issue the certificate.');
		}

		await logAudit({
			actorId: session.user.id,
			action: 'certificate.issued',
			entityType: 'certificate',
			entityId: certificate.id,
			metadata: {
				certificateNo: certificate.certificateNo,
				overrideOutstanding: data.overrideOutstanding,
			},
		});

		return certificate;
	});

const revokeSchema = z.object({
	id: z.string().trim().min(1),
	revoked: z.boolean(),
	reason: z
		.string()
		.trim()
		.min(10, 'Give a reason of at least 10 characters.')
		.max(500),
});

export const setCertificateRevoked = createServerFn({ method: 'POST' })
	.validator((input: unknown) => revokeSchema.parse(input))
	.handler(
		async ({ data }): Promise<{ id: string; revokedAt: string | null }> => {
			const session = await ensureAdmin();

			const certificate = await db.certificate.update({
				where: { id: data.id },
				data: {
					revokedAt: data.revoked ? new Date() : null,
					...(data.revoked
						? {
								revokedReason: data.reason,
								revokedById: session.user.id,
							}
						: { revokedReason: null, revokedById: null }),
				},
				select: { id: true, revokedAt: true },
			});

			await logAudit({
				actorId: session.user.id,
				action: data.revoked ? 'certificate.revoked' : 'certificate.reinstated',
				entityType: 'certificate',
				entityId: data.id,
				metadata: { reason: data.reason },
			});

			return {
				id: certificate.id,
				revokedAt: certificate.revokedAt
					? certificate.revokedAt.toISOString()
					: null,
			};
		},
	);

const archiveSchema = z.object({
	id: z.string().trim().min(1),
	reason: z.string().trim().min(10, 'Give a reason of at least 10 characters.'),
});

/** Archives a certificate. Printed numbers are never deleted or recycled. */
export const archiveCertificate = createServerFn({ method: 'POST' })
	.validator((input: unknown) => archiveSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();

		const archived = await db.certificate.update({
			where: { id: data.id },
			data: {
				archivedAt: new Date(),
				archivedReason: data.reason,
				isCurrent: false,
			},
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'certificate.archived',
			entityType: 'certificate',
			entityId: data.id,
			metadata: { reason: data.reason },
		});

		return archived;
	});

/**
 * Issues a replacement certificate for the same enrolment. The old number is
 * retained (superseded), and the new number comes from the shared generator.
 */
export const reissueCertificate = createServerFn({ method: 'POST' })
	.validator((input: unknown) => archiveSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string; certificateNo: string }> => {
		const session = await ensureAdmin();

		try {
			const result = await withTransactionRetry(() =>
				db.$transaction(
					async (tx) => {
						const previous = await tx.certificate.findUnique({
							where: { id: data.id },
							select: {
								id: true,
								enrollmentId: true,
								reissueCount: true,
								enrollment: {
									select: {
										status: true,
										agreedPrice: true,
										discountAmount: true,
										payments: { select: { amount: true } },
										refunds: { select: { amount: true } },
									},
								},
							},
						});

						if (!previous) {
							throw new Error('Certificate not found.');
						}
						if (previous.enrollment.status !== 'completed') {
							throw new Error('Only completed enrolments can be reissued.');
						}

						const balance = enrollmentBalance({
							agreedPrice: previous.enrollment.agreedPrice,
							discountAmount: previous.enrollment.discountAmount,
							payments: previous.enrollment.payments,
							refunds: previous.enrollment.refunds,
						});
						if (balance > 0) {
							throw new Error(
								`Settle the remaining ${formatTaka(balance)} before reissuing.`,
							);
						}

						await tx.certificate.update({
							where: { id: previous.id },
							data: { isCurrent: false },
						});

						const created = await withUniqueRetry(
							generateCertificateNo,
							(certificateNo) =>
								tx.certificate.create({
									data: {
										enrollmentId: previous.enrollmentId,
										certificateNo,
										issuedById: session.user.id,
										reissueOfId: previous.id,
										reissueCount: previous.reissueCount + 1,
										reissueReason: data.reason,
									},
									select: { id: true, certificateNo: true },
								}),
						);

						return created;
					},
					{ isolationLevel: 'Serializable' },
				),
			);

			await logAudit({
				actorId: session.user.id,
				action: 'certificate.reissued',
				entityType: 'certificate',
				entityId: data.id,
				metadata: {
					newCertificateNo: result.certificateNo,
					reason: data.reason,
				},
			});

			return result;
		} catch (error) {
			throw toDomainError(error, 'Could not reissue the certificate.');
		}
	});
