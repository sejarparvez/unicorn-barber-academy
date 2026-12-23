// Browser uploads straight to Cloudinary with a short-lived signature minted by
// an admin-only server function, so the API secret never reaches the client.
import { useState } from 'react';
import type { AvatarUploadSignature } from '@/server/cloudinary';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export const IMAGE_MIME_TYPES = [
	'image/jpeg',
	'image/png',
	'image/webp',
	'image/avif',
] as const;

export type UploadedImage = {
	url: string;
	width: number;
	height: number;
};

export function isAcceptedImage(type: string) {
	return IMAGE_MIME_TYPES.some((accepted) => accepted === type);
}

export function useCloudinaryUpload(
	getSignature: () => Promise<AvatarUploadSignature>,
) {
	const [uploading, setUploading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	async function upload(file: File): Promise<UploadedImage | null> {
		if (uploading) {
			return null;
		}

		if (!isAcceptedImage(file.type)) {
			setError('Use a JPEG, PNG, WebP or AVIF image.');
			return null;
		}

		if (file.size > MAX_UPLOAD_BYTES) {
			setError('Images must be 5 MB or smaller.');
			return null;
		}

		setUploading(true);
		setError(null);

		try {
			const signature = await getSignature();

			if (Date.now() >= signature.expiresAt * 1000) {
				throw new Error('This upload link has expired. Please try again.');
			}

			const formData = new FormData();
			formData.append('file', file);
			formData.append('api_key', signature.apiKey);
			formData.append('timestamp', String(signature.timestamp));
			formData.append('public_id', signature.publicId);
			formData.append('allowed_formats', signature.allowedFormats);
			formData.append('signature', signature.signature);

			const response = await fetch(signature.uploadUrl, {
				method: 'POST',
				body: formData,
			});

			const payload = (await response.json().catch(() => null)) as {
				secure_url?: string;
				width?: number;
				height?: number;
				error?: { message?: string };
			} | null;

			if (!response.ok || !payload?.secure_url) {
				throw new Error(
					payload?.error?.message ??
						'Could not upload the image. Please try again.',
				);
			}

			return {
				url: payload.secure_url,
				width: payload.width ?? 0,
				height: payload.height ?? 0,
			};
		} catch (uploadError) {
			setError(
				uploadError instanceof Error
					? uploadError.message
					: 'Image upload failed.',
			);
			return null;
		} finally {
			setUploading(false);
		}
	}

	return { upload, uploading, error, clearError: () => setError(null) };
}
