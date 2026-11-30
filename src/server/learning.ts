import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureSession } from '@/lib/auth.functions';
import { db } from '@/lib/db';

export type MyLearning = {
	enrollmentId: string;
	programTitle: string;
	completedModules: number;
	totalModules: number;
	percentage: number;
	modules: {
		id: string;
		title: string;
		description: string;
		position: number;
		status: 'not_started' | 'in_progress' | 'completed';
		score: number | null;
	}[];
	materials: {
		id: string;
		title: string;
		url: string;
		type: 'link' | 'pdf' | 'video' | 'other';
		moduleTitle: string | null;
	}[];
};

export const getMyLearning = createServerFn({ method: 'GET' })
	.validator((input: unknown) =>
		z.object({ enrollmentId: z.string().trim().min(1) }).parse(input),
	)
	.handler(async ({ data }): Promise<MyLearning | null> => {
		const session = await ensureSession();

		const enrollment = await db.enrollment.findFirst({
			where: { id: data.enrollmentId, userId: session.user.id },
			select: {
				batch: {
					select: {
						program: {
							select: {
								title: true,
								modules: {
									orderBy: { position: 'asc' },
									select: {
										id: true,
										title: true,
										description: true,
										position: true,
										progress: {
											where: { enrollmentId: data.enrollmentId },
											select: { status: true, score: true },
										},
									},
								},
								materials: {
									orderBy: { createdAt: 'desc' },
									select: {
										id: true,
										title: true,
										url: true,
										type: true,
										module: { select: { title: true } },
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

		const modules = enrollment.batch.program.modules.map((module) => ({
			id: module.id,
			title: module.title,
			description: module.description,
			position: module.position,
			status: module.progress[0]?.status ?? ('not_started' as const),
			score: module.progress[0]?.score ?? null,
		}));
		const completedModules = modules.filter(
			(module) => module.status === 'completed',
		).length;

		return {
			enrollmentId: data.enrollmentId,
			programTitle: enrollment.batch.program.title,
			completedModules,
			totalModules: modules.length,
			percentage:
				modules.length === 0
					? 0
					: Math.round((completedModules / modules.length) * 100),
			modules,
			materials: enrollment.batch.program.materials.map((material) => ({
				id: material.id,
				title: material.title,
				url: material.url,
				type: material.type,
				moduleTitle: material.module?.title ?? null,
			})),
		};
	});
