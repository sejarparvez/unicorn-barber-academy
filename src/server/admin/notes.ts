import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';

export type EnrollmentNoteView = {
	id: string;
	body: string;
	authorName: string | null;
	createdAt: string;
};

const enrollmentIdSchema = z.object({ enrollmentId: z.string().trim().min(1) });

export type EnrollmentEventView = {
	id: string;
	fromStatus: string | null;
	toStatus: string;
	reason: string | null;
	actorName: string | null;
	createdAt: string;
};

export const getEnrollmentEvents = createServerFn({ method: 'GET' })
	.validator((input: unknown) => enrollmentIdSchema.parse(input))
	.handler(async ({ data }): Promise<EnrollmentEventView[]> => {
		await ensureAdmin();

		const rows = await db.enrollmentEvent.findMany({
			where: { enrollmentId: data.enrollmentId },
			orderBy: { createdAt: 'desc' },
			select: {
				id: true,
				fromStatus: true,
				toStatus: true,
				reason: true,
				createdAt: true,
				actor: { select: { name: true } },
			},
		});

		return rows.map((row) => ({
			id: row.id,
			fromStatus: row.fromStatus,
			toStatus: row.toStatus,
			reason: row.reason,
			actorName: row.actor?.name ?? null,
			createdAt: row.createdAt.toISOString(),
		}));
	});

export const getEnrollmentNotes = createServerFn({ method: 'GET' })
	.validator((input: unknown) => enrollmentIdSchema.parse(input))
	.handler(async ({ data }): Promise<EnrollmentNoteView[]> => {
		await ensureAdmin();

		const rows = await db.enrollmentNote.findMany({
			where: { enrollmentId: data.enrollmentId },
			orderBy: { createdAt: 'desc' },
			select: {
				id: true,
				body: true,
				createdAt: true,
				author: { select: { name: true } },
			},
		});

		return rows.map((row) => ({
			id: row.id,
			body: row.body,
			authorName: row.author?.name ?? null,
			createdAt: row.createdAt.toISOString(),
		}));
	});

export const addEnrollmentNote = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			enrollmentId: z.string().trim().min(1),
			body: z.string().trim().min(2).max(2000),
		}),
	)
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();

		const note = await db.enrollmentNote.create({
			data: {
				enrollmentId: data.enrollmentId,
				body: data.body,
				authorId: session.user.id,
			},
			select: { id: true },
		});

		return note;
	});

export const deleteEnrollmentNote = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			id: z.string().trim().min(1),
			enrollmentId: z.string().trim().min(1),
		}),
	)
	.handler(async ({ data }): Promise<{ id: string }> => {
		await ensureAdmin();

		return db.enrollmentNote.delete({
			where: { id: data.id, enrollmentId: data.enrollmentId },
			select: { id: true },
		});
	});
