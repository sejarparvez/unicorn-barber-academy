import {
	IconLoader2,
	IconPhoto,
	IconTrash,
	IconUpload,
} from '@tabler/icons-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { getGalleryImageUploadSignature } from '@/server/cloudinary';
import { useCloudinaryUpload } from '../use-cloudinary-upload';

type GalleryImageUploadProps = {
	src: string;
	width: number;
	height: number;
	onChange: (image: { src: string; width: number; height: number }) => void;
	disabled?: boolean;
};

export function GalleryImageUpload({
	src,
	width,
	height,
	onChange,
	disabled,
}: GalleryImageUploadProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [dimensionError, setDimensionError] = useState<string | null>(null);
	const { upload, uploading, error } = useCloudinaryUpload(
		getGalleryImageUploadSignature,
	);

	async function onFile(file: File) {
		const result = await upload(file);
		if (!result) {
			return;
		}

		if (result.width < 1 || result.height < 1) {
			setDimensionError(
				'Cloudinary did not return image dimensions. Please try uploading again.',
			);
			return;
		}

		setDimensionError(null);
		onChange({ src: result.url, width: result.width, height: result.height });
	}

	const hasImage = src.trim().length > 0;

	return (
		<div className="flex flex-col gap-3">
			<input
				ref={inputRef}
				type="file"
				accept="image/jpeg,image/png,image/webp,image/avif"
				className="sr-only"
				tabIndex={-1}
				onChange={(event) => {
					const file = event.target.files?.[0];
					event.target.value = '';
					if (file) {
						void onFile(file);
					}
				}}
			/>

			<div className="relative overflow-hidden rounded-xl border border-border bg-muted/20">
				{hasImage ? (
					<img src={src} alt="" className="max-h-80 w-full object-contain" />
				) : (
					<div className="flex aspect-16/9 w-full flex-col items-center justify-center gap-2 border border-border border-dashed text-muted-foreground">
						<IconPhoto className="size-8" stroke={1.5} aria-hidden />
						<p className="px-6 text-center text-xs">No image uploaded yet</p>
					</div>
				)}

				{hasImage ? (
					<Button
						type="button"
						variant="outline"
						size="icon-sm"
						title="Remove image"
						aria-label="Remove image"
						className="absolute top-2 right-2 bg-background/90 backdrop-blur"
						disabled={disabled || uploading}
						onClick={() => onChange({ src: '', width: 0, height: 0 })}
					>
						<IconTrash stroke={1.75} />
					</Button>
				) : null}
			</div>

			<Button
				type="button"
				variant="outline"
				size="sm"
				className="w-full"
				disabled={disabled || uploading}
				onClick={() => inputRef.current?.click()}
			>
				{uploading ? (
					<IconLoader2 className="animate-spin" stroke={1.75} />
				) : (
					<IconUpload stroke={1.75} />
				)}
				{uploading
					? 'Uploading…'
					: hasImage
						? 'Replace image'
						: 'Choose an image'}
			</Button>

			<p className="text-muted-foreground text-xs">
				JPEG, PNG, WebP or AVIF, up to 5 MB. Image dimensions are captured
				automatically for the gallery layout.
			</p>

			{(error ?? dimensionError) ? (
				<p role="alert" className="text-destructive text-xs">
					{error ?? dimensionError}
				</p>
			) : null}

			{hasImage && width > 0 && height > 0 ? (
				<p className="font-mono text-muted-foreground text-[11px] uppercase tracking-[0.14em]">
					{width} × {height}
				</p>
			) : null}
		</div>
	);
}
