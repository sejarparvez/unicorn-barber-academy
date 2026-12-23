// Shared upload state for the blog editor's cover and inline image controls.
import { getPostImageUploadSignature } from '@/server/cloudinary';
import { useCloudinaryUpload } from '../use-cloudinary-upload';

export const MAX_POST_IMAGE_BYTES = 5 * 1024 * 1024;

export const POST_IMAGE_MIME_TYPES = [
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/avif',
] as const;

export function isAcceptedPostImage(type: string) {
	return POST_IMAGE_MIME_TYPES.some((accepted) => accepted === type);
}

export function useImageUpload() {
	const {
		upload: uploadImage,
		uploading,
		error,
		clearError,
	} = useCloudinaryUpload(getPostImageUploadSignature);

	async function upload(file: File): Promise<string | null> {
		const result = await uploadImage(file);
		return result?.url ?? null;
	}

	return { upload, uploading, error, clearError };
}
