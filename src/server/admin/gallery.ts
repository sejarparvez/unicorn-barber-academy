import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import {
	type GalleryImageFormValues,
	galleryImageSchema,
} from '@/components/pages/dashboard/gallery/schemas';
import type { AdminGalleryImage } from '@/components/pages/gallery/types';
import { ensureAdmin } from '@/lib/auth.functions';
import { db } from '@/lib/db';
import { logAudit } from '@/server/audit';

const idSchema = z.object({ id: z.string().trim().min(1) });
const updateSchema = galleryImageSchema.extend({
	id: z.string().trim().min(1),
});
const hiddenSchema = z.object({
	id: z.string().trim().min(1),
	hidden: z.boolean(),
});
const reorderSchema = z.object({
	orderedIds: z.array(z.string().trim().min(1)).min(1),
});

const SELECT = {
	id: true,
	src: true,
	title: true,
	alt: true,
	width: true,
	height: true,
	position: true,
	hidden: true,
} as const;

export const getAdminGalleryImages = createServerFn({ method: 'GET' }).handler(
	async (): Promise<AdminGalleryImage[]> => {
		await ensureAdmin();
		return db.galleryImage.findMany({
			orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
			select: SELECT,
		});
	},
);

export const getAdminGalleryImage = createServerFn({ method: 'GET' })
	.validator((input: unknown) => idSchema.parse(input))
	.handler(async ({ data }): Promise<AdminGalleryImage | null> => {
		await ensureAdmin();
		return db.galleryImage.findUnique({
			where: { id: data.id },
			select: SELECT,
		});
	});

export const createGalleryImage = createServerFn({ method: 'POST' })
	.validator((input: unknown) => galleryImageSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();
		const last = await db.galleryImage.aggregate({
			_max: { position: true },
		});

		const image = await db.galleryImage.create({
			data: {
				src: data.src,
				title: data.title,
				alt: data.alt,
				width: data.width,
				height: data.height,
				hidden: data.hidden,
				position: (last._max.position ?? -1) + 1,
			},
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'gallery_image.created',
			entityType: 'gallery_image',
			entityId: image.id,
			metadata: { title: data.title },
		});

		return image;
	});

export const updateGalleryImage = createServerFn({ method: 'POST' })
	.validator((input: unknown) => updateSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();
		const existing = await db.galleryImage.findUnique({
			where: { id: data.id },
			select: { id: true },
		});

		if (!existing) {
			throw new Error('That gallery image no longer exists.');
		}

		const values: GalleryImageFormValues = {
			src: data.src,
			title: data.title,
			alt: data.alt,
			width: data.width,
			height: data.height,
			hidden: data.hidden,
		};

		const image = await db.galleryImage.update({
			where: { id: data.id },
			data: values,
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'gallery_image.updated',
			entityType: 'gallery_image',
			entityId: image.id,
			metadata: { title: data.title },
		});

		return image;
	});

export const setGalleryImageHidden = createServerFn({ method: 'POST' })
	.validator((input: unknown) => hiddenSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string; hidden: boolean }> => {
		const session = await ensureAdmin();
		const image = await db.galleryImage.update({
			where: { id: data.id },
			data: { hidden: data.hidden },
			select: { id: true, hidden: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: data.hidden ? 'gallery_image.hidden' : 'gallery_image.shown',
			entityType: 'gallery_image',
			entityId: image.id,
		});

		return image;
	});

export const deleteGalleryImage = createServerFn({ method: 'POST' })
	.validator((input: unknown) => idSchema.parse(input))
	.handler(async ({ data }): Promise<{ id: string }> => {
		const session = await ensureAdmin();
		const image = await db.galleryImage.delete({
			where: { id: data.id },
			select: { id: true },
		});

		await logAudit({
			actorId: session.user.id,
			action: 'gallery_image.deleted',
			entityType: 'gallery_image',
			entityId: image.id,
		});

		return image;
	});

/**
 * Persists the full display order. `orderedIds` must be an exact permutation
 * of existing ids so a stale client can never silently drop or duplicate rows.
 */
export const reorderGalleryImages = createServerFn({ method: 'POST' })
	.validator((input: unknown) => reorderSchema.parse(input))
	.handler(async ({ data }): Promise<{ count: number }> => {
		const session = await ensureAdmin();
		const unique = new Set(data.orderedIds);

		if (unique.size !== data.orderedIds.length) {
			throw new Error('Duplicate gallery images in order.');
		}

		await db.$transaction(async (tx) => {
			const existing = await tx.galleryImage.findMany({
				select: { id: true },
			});
			const ids = new Set(existing.map((row) => row.id));

			if (
				ids.size !== data.orderedIds.length ||
				data.orderedIds.some((id) => !ids.has(id))
			) {
				throw new Error('Gallery order is out of date. Refresh and try again.');
			}

			await Promise.all(
				data.orderedIds.map((id, position) =>
					tx.galleryImage.update({
						where: { id },
						data: { position },
					}),
				),
			);
		});

		await logAudit({
			actorId: session.user.id,
			action: 'gallery_image.reordered',
			entityType: 'gallery_image',
			metadata: { count: data.orderedIds.length },
		});

		return { count: data.orderedIds.length };
	});
