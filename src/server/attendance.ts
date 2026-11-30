import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureSession } from '@/lib/auth.functions';
import { db } from '@/lib/db';

export type MyAttendance = {
	enrollmentId: string;
	programTitle: string;
	batchName: string;
	schedule: string;
	summary: {
		present: number;
		absent: number;
		late: number;
		excused: number;
		total: number;
		percentage: number;
	};
	sessions: {
		id: string;
		startsAt: string;
		endsAt: string | null;
		topic: string | null;
		status: 'present' | 'absent' | 'late' | 'excused' | null;
		note: string | null;
	}[];
};

export const getMyAttendance = createServerFn({ method: 'GET' })
	.validator((input: unknown) =>
		z.object({ enrollmentId: z.string().trim().min(1) }).parse(input),
	)
	.handler(async ({ data }): Promise<MyAttendance | null> => {
		const session = await ensureSession();

		const enrollment = await db.enrollment.findFirst({
			where: { id: data.enrollmentId, userId: session.user.id },
			select: {
				batch: {
					select: {
						name: true,
						schedule: true,
						program: { select: { title: true } },
						sessions: {
							orderBy: { startsAt: 'asc' },
							select: {
								id: true,
								startsAt: true,
								endsAt: true,
								topic: true,
								attendance: {
									where: { enrollmentId: data.enrollmentId },
									select: { status: true, note: true },
								},
							},
						},
					},
				},
			},
		});

		if (!enrollment) {
			return null;
		}

		const counts = { present: 0, absent: 0, late: 0, excused: 0 };
		for (const item of enrollment.batch.sessions) {
			const record = item.attendance[0];
			if (record) {
				counts[record.status] += 1;
			}
		}
		const total = counts.present + counts.absent + counts.late + counts.excused;

		return {
			enrollmentId: data.enrollmentId,
			programTitle: enrollment.batch.program.title,
			batchName: enrollment.batch.name,
			schedule: enrollment.batch.schedule,
			summary: {
				...counts,
				total,
				percentage:
					total === 0
						? 0
						: Math.round(((counts.present + counts.late) / total) * 100),
			},
			sessions: enrollment.batch.sessions.map((item) => ({
				id: item.id,
				startsAt: item.startsAt.toISOString(),
				endsAt: item.endsAt ? item.endsAt.toISOString() : null,
				topic: item.topic,
				status: item.attendance[0]?.status ?? null,
				note: item.attendance[0]?.note ?? null,
			})),
		};
	});
