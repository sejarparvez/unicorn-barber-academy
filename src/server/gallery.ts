import { createServerFn } from '@tanstack/react-start';
import type { GalleryImage } from '@/components/pages/gallery/types';
import { db } from '@/lib/db';

const PUBLIC_SELECT = {
	id: true,
	src: true,
	title: true,
	alt: true,
	width: true,
	height: true,
} as const;

/** Visible gallery photos in admin-defined order. */
export const getGalleryImages = createServerFn({ method: 'GET' }).handler(
	async (): Promise<GalleryImage[]> =>
		db.galleryImage.findMany({
			where: { hidden: false },
			orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
			select: PUBLIC_SELECT,
		}),
);
