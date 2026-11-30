import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';

export type AdminAuditEntry = {
	id: string;
	action: string;
	entityType: string;
	entityId: string | null;
	metadata: string | null;
	actorName: string | null;
	ip: string | null;
	createdAt: string;
};

const listSchema = z.object({
	entityType: z.string().trim().max(40).optional(),
	action: z.string().trim().max(60).optional(),
	limit: z.number().int().min(1).max(200).optional().default(100),
});

export const getAuditLog = createServerFn({ method: 'GET' })
	.validator((input: unknown) => listSchema.parse(input ?? {}))
	.handler(async ({ data }): Promise<AdminAuditEntry[]> => {
		await ensureAdmin();

		const rows = await db.auditLog.findMany({
			where: {
				...(data.entityType ? { entityType: data.entityType } : {}),
				...(data.action ? { action: data.action } : {}),
			},
			orderBy: { createdAt: 'desc' },
			take: data.limit,
			select: {
				id: true,
				action: true,
				entityType: true,
				entityId: true,
				metadata: true,
				ip: true,
				createdAt: true,
				actor: { select: { name: true } },
			},
		});

		return rows.map((row) => ({
			id: row.id,
			action: row.action,
			entityType: row.entityType,
			entityId: row.entityId,
			metadata: row.metadata ? JSON.stringify(row.metadata) : null,
			actorName: row.actor?.name ?? null,
			ip: row.ip,
			createdAt: row.createdAt.toISOString(),
		}));
	});
