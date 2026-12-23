import { z } from 'zod';

export const GALLERY_TITLE_MAX = 140;
export const GALLERY_ALT_MAX = 160;

export const galleryImageSchema = z.object({
	src: z
		.string()
		.trim()
		.min(1, 'Upload an image first.')
		.refine((value) => /^https:\/\//i.test(value), {
			message: 'Image must be uploaded to Cloudinary over HTTPS.',
		}),
	title: z
		.string()
		.trim()
		.min(2, 'Please enter a title.')
		.max(
			GALLERY_TITLE_MAX,
			`Title must be ${GALLERY_TITLE_MAX} characters or fewer.`,
		),
	alt: z
		.string()
		.trim()
		.min(2, 'Please enter descriptive alt text.')
		.max(
			GALLERY_ALT_MAX,
			`Alt text must be ${GALLERY_ALT_MAX} characters or fewer.`,
		),
	width: z.number().int().min(1).max(20000),
	height: z.number().int().min(1).max(20000),
	hidden: z.boolean(),
});

export type GalleryImageFormValues = z.infer<typeof galleryImageSchema>;

export function createEmptyGalleryImage(): GalleryImageFormValues {
	return {
		src: '',
		title: '',
		alt: '',
		width: 0,
		height: 0,
		hidden: false,
	};
}
