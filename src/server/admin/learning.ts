import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { logAudit } from '@/server/audit';

export type ProgressStatusValue = 'not_started' | 'in_progress' | 'completed';
export type MaterialTypeValue = 'link' | 'pdf' | 'video' | 'other';

export type ProgramLearning = {
	programId: string;
	programTitle: string;
	modules: {
		id: string;
		title: string;
		description: string;
		position: number;
	}[];
	materials: {
		id: string;
		title: string;
		url: string;
		type: MaterialTypeValue;
		moduleId: string | null;
		createdAt: string;
	}[];
};

export type EnrollmentProgress = {
	enrollmentId: string;
	programId: string;
	programTitle: string;
	modules: {
		id: string;
		title: string;
		position: number;
		status: ProgressStatusValue;
		score: number | null;
	}[];
};

export const getProgramLearning = createServerFn({ method: 'GET' })
	.validator((input: unknown) =>
		z.object({ programId: z.string().trim().min(1) }).parse(input),
	)
	.handler(async ({ data }): Promise<ProgramLearning | null> => {
		await ensureAdmin();

		const program = await db.program.findUnique({
			where: { id: data.programId },
			select: {
				title: true,
				modules: {
					orderBy: { position: 'asc' },
					select: { id: true, title: true, description: true, position: true },
				},
				materials: {
					orderBy: { createdAt: 'desc' },
					select: {
						id: true,
						title: true,
						url: true,
						type: true,
						moduleId: true,
						createdAt: true,
					},
				},
			},
		});

		if (!program) {
			return null;
		}

		return {
			programId: data.programId,
			programTitle: program.title,
			modules: program.modules,
			materials: program.materials.map((material) => ({
				...material,
				createdAt: material.createdAt.toISOString(),
			})),
		};
	});

export const createCourseMaterial = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			programId: z.string().trim().min(1),
			moduleId: z.string().trim().min(1).optional(),
			title: z.string().trim().min(2).max(120),
			url: z.url('Enter a valid link.'),
			type: z.enum(['link', 'pdf', 'video', 'other']),
		}),
	)
	.handler(async ({ data }) => {
		const session = await ensureAdmin();

		const material = await db.courseMaterial.create({
			data: {
				programId: data.programId,
				moduleId: data.moduleId,
				title: data.title,
				url: data.url,
				type: data.type,
				createdById: session.user.id,
			},
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'material.created',
			entityType: 'program',
			entityId: data.programId,
			metadata: { title: data.title, type: data.type },
		});

		return material;
	});

export const setModuleProgress = createServerFn({ method: 'POST' })
	.validator(
		z.object({
			enrollmentId: z.string().trim().min(1),
			moduleId: z.string().trim().min(1),
			status: z.enum(['not_started', 'in_progress', 'completed']),
			score: z.number().int().min(0).max(100).optional(),
		}),
	)
	.handler(async ({ data }) => {
		const session = await ensureAdmin();

		const progress = await db.moduleProgress.upsert({
			where: {
				enrollmentId_moduleId: {
					enrollmentId: data.enrollmentId,
					moduleId: data.moduleId,
				},
			},
			create: {
				enrollmentId: data.enrollmentId,
				moduleId: data.moduleId,
				status: data.status,
				score: data.score ?? null,
				completedAt: data.status === 'completed' ? new Date() : null,
			},
			update: {
				status: data.status,
				score: data.score ?? null,
				completedAt: data.status === 'completed' ? new Date() : null,
			},
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'progress.updated',
			entityType: 'enrollment',
			entityId: data.enrollmentId,
			metadata: {
				moduleId: data.moduleId,
				status: data.status,
				score: data.score ?? null,
			},
		});

		return progress;
	});

export const getEnrollmentProgress = createServerFn({ method: 'GET' })
	.validator((input: unknown) =>
		z.object({ enrollmentId: z.string().trim().min(1) }).parse(input),
	)
	.handler(async ({ data }): Promise<EnrollmentProgress | null> => {
		await ensureAdmin();

		const enrollment = await db.enrollment.findUnique({
			where: { id: data.enrollmentId },
			select: {
				batch: {
					select: {
						program: {
							select: {
								id: true,
								title: true,
								modules: {
									orderBy: { position: 'asc' },
									select: {
										id: true,
										title: true,
										position: true,
										progress: {
											where: { enrollmentId: data.enrollmentId },
											select: { status: true, score: true },
										},
									},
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

		return {
			enrollmentId: data.enrollmentId,
			programId: enrollment.batch.program.id,
			programTitle: enrollment.batch.program.title,
			modules: enrollment.batch.program.modules.map((module) => ({
				id: module.id,
				title: module.title,
				position: module.position,
				status: module.progress[0]?.status ?? 'not_started',
				score: module.progress[0]?.score ?? null,
			})),
		};
	});
