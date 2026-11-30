import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { logAudit } from '@/server/audit';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

const STATUSES = ['present', 'absent', 'late', 'excused'] as const;

export type BatchAttendance = {
	batchId: string;
	batchName: string;
	students: {
		enrollmentId: string;
		name: string;
		present: number;
		absent: number;
		late: number;
		excused: number;
		total: number;
		percentage: number;
	}[];
	sessions: {
		id: string;
		startsAt: string;
		endsAt: string | null;
		topic: string | null;
		records: Record<string, AttendanceStatus>;
	}[];
};

export const createBatchSession = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			batchId: z.string().trim().min(1),
			startsAt: z.iso.datetime({ message: 'Choose a valid date and time.' }),
			endsAt: z.iso.datetime().optional(),
			topic: z.string().trim().max(120).optional(),
		}),
	)
	.handler(async ({ data }) => {
		const session = await ensureAdmin();

		const created = await db.batchSession.create({
			data: {
				batchId: data.batchId,
				startsAt: new Date(data.startsAt),
				endsAt: data.endsAt ? new Date(data.endsAt) : null,
				topic: data.topic?.length ? data.topic : null,
			},
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'attendance.session_created',
			entityType: 'batch',
			entityId: data.batchId,
			metadata: { startsAt: data.startsAt, topic: data.topic ?? null },
		});

		return created;
	});

export const markAttendance = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			sessionId: z.string().trim().min(1),
			records: z
				.array(
					z.object({
						enrollmentId: z.string().trim().min(1),
						status: z.enum(STATUSES),
						note: z.string().trim().max(300).optional(),
					}),
				)
				.min(1),
		}),
	)
	.handler(async ({ data }) => {
		const session = await ensureAdmin();

		await db.$transaction(
			data.records.map((record) =>
				db.attendanceRecord.upsert({
					where: {
						sessionId_enrollmentId: {
							sessionId: data.sessionId,
							enrollmentId: record.enrollmentId,
						},
					},
					create: {
						sessionId: data.sessionId,
						enrollmentId: record.enrollmentId,
						status: record.status,
						note: record.note?.length ? record.note : null,
						markedById: session.user.id,
					},
					update: {
						status: record.status,
						note: record.note?.length ? record.note : null,
						markedById: session.user.id,
					},
				}),
			),
		);

		await logAudit({
			actorId: session.user.id,
			action: 'attendance.marked',
			entityType: 'batch_session',
			entityId: data.sessionId,
			metadata: { count: data.records.length },
		});

		return { saved: data.records.length };
	});

export const getBatchAttendance = createServerFn({ method: 'GET' })
	.validator((input: unknown) =>
		z.object({ batchId: z.string().trim().min(1) }).parse(input),
	)
	.handler(async ({ data }): Promise<BatchAttendance | null> => {
		await ensureAdmin();

		const batch = await db.batch.findUnique({
			where: { id: data.batchId },
			select: {
				name: true,
				enrollments: {
					where: { status: 'active' },
					select: {
						id: true,
						user: { select: { name: true } },
					},
				},
				sessions: {
					orderBy: { startsAt: 'asc' },
					select: {
						id: true,
						startsAt: true,
						endsAt: true,
						topic: true,
						attendance: {
							select: { enrollmentId: true, status: true },
						},
					},
				},
			},
		});

		if (!batch) {
			return null;
		}

		return {
			batchId: data.batchId,
			batchName: batch.name,
			students: batch.enrollments.map((enrollment) => {
				const counts = { present: 0, absent: 0, late: 0, excused: 0 };
				for (const session of batch.sessions) {
					const record = session.attendance.find(
						(item) => item.enrollmentId === enrollment.id,
					);
					if (record) {
						counts[record.status] += 1;
					}
				}
				const total =
					counts.present + counts.absent + counts.late + counts.excused;
				return {
					enrollmentId: enrollment.id,
					name: enrollment.user.name,
					...counts,
					total,
					percentage:
						total === 0
							? 0
							: Math.round(((counts.present + counts.late) / total) * 100),
				};
			}),
			sessions: batch.sessions.map((session) => ({
				id: session.id,
				startsAt: session.startsAt.toISOString(),
				endsAt: session.endsAt ? session.endsAt.toISOString() : null,
				topic: session.topic,
				records: Object.fromEntries(
					session.attendance.map((record) => [
						record.enrollmentId,
						record.status,
					]),
				),
			})),
		};
	});
