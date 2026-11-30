import { getRequestHeaders } from '@tanstack/react-start/server';
import { db } from '@/lib/db';
import type { Prisma } from '../../prisma/generated/prisma/client';

export type AuditEntry = {
	actorId?: string | null;
	action: string;
	entityType: string;
	entityId?: string | null;
	metadata?: Record<string, unknown>;
};

/**
 * Best-effort append-only audit write. Called after a business transaction
 * commits; an audit failure never rolls back the action itself.
 */
export async function logAudit(entry: AuditEntry): Promise<void> {
	try {
		const headers = getRequestHeaders();
		const ip =
			headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
			headers.get('x-real-ip') ||
			null;

		await db.auditLog.create({
			data: {
				actorId: entry.actorId ?? null,
				action: entry.action,
				entityType: entry.entityType,
				entityId: entry.entityId ?? null,
				metadata: entry.metadata
					? (entry.metadata as Prisma.InputJsonValue)
					: undefined,
				ip,
			},
			select: { id: true },
		});
	} catch (error) {
		console.error('[audit] Could not write audit entry:', error);
	}
}
