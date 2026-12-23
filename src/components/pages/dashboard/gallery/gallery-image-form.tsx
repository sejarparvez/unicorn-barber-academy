import { zodResolver } from '@hookform/resolvers/zod';
import { IconArrowLeft, IconWand } from '@tabler/icons-react';
import { Link, useNavigate, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { AuthAlert } from '@/components/pages/auth/auth-alert';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { createGalleryImage, updateGalleryImage } from '@/server/admin/gallery';
import { GalleryImageUpload } from './gallery-image-upload';
import {
	GALLERY_ALT_MAX,
	GALLERY_TITLE_MAX,
	type GalleryImageFormValues,
	galleryImageSchema,
} from './schemas';

export function GalleryImageForm({
	mode,
	imageId,
	defaultValues,
}: {
	mode: 'create' | 'edit';
	imageId?: string;
	defaultValues: GalleryImageFormValues;
}) {
	const router = useRouter();
	const navigate = useNavigate();
	const [serverError, setServerError] = useState<string | null>(null);

	const {
		register,
		handleSubmit,
		setValue,
		getValues,
		watch,
		formState: { errors, isSubmitting },
	} = useForm<GalleryImageFormValues>({
		resolver: zodResolver(galleryImageSchema),
		defaultValues,
		mode: 'onTouched',
	});

	const src = watch('src');
	const width = watch('width');
	const height = watch('height');

	function useTitleAsAlt() {
		const title = getValues('title').trim();
		if (!title) {
			toast.error('Add a title first.');
			return;
		}
		setValue('alt', title, { shouldValidate: true, shouldDirty: true });
	}

	async function onSubmit(values: GalleryImageFormValues) {
		setServerError(null);

		try {
			if (mode === 'edit' && imageId) {
				await updateGalleryImage({ data: { id: imageId, ...values } });
				toast.success('Gallery image updated.');
			} else {
				await createGalleryImage({ data: values });
				toast.success('Gallery image added.');
			}

			await router.invalidate();
			await navigate({ to: '/dashboard/gallery' });
		} catch (error) {
			setServerError(
				error instanceof Error
					? error.message
					: 'Could not save the gallery image. Please try again.',
			);
		}
	}

	return (
		<form
			noValidate
			onSubmit={handleSubmit(onSubmit, () =>
				toast.error('Please fix the highlighted fields and try again.'),
			)}
			className="flex flex-col gap-6"
		>
			<div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
				<div className="flex flex-col gap-6">
					<Card>
						<CardHeader>
							<CardTitle>Photo</CardTitle>
							<CardDescription>
								Upload from your device. Cloudinary stores the image and returns
								its dimensions for the gallery layout.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<FieldGroup className="gap-6">
								<Field data-invalid={!!errors.src}>
									<GalleryImageUpload
										src={src}
										width={width}
										height={height}
										disabled={isSubmitting}
										onChange={(image) => {
											setValue('src', image.src, {
												shouldValidate: true,
												shouldDirty: true,
											});
											setValue('width', image.width, {
												shouldValidate: true,
												shouldDirty: true,
											});
											setValue('height', image.height, {
												shouldValidate: true,
												shouldDirty: true,
											});
										}}
									/>
									<FieldError errors={[errors.src]} />
								</Field>
							</FieldGroup>
						</CardContent>
					</Card>

					<Card>
						<CardHeader>
							<CardTitle>Caption &amp; accessibility</CardTitle>
							<CardDescription>
								The title appears on the photo and in search metadata; alt text
								describes the image to screen readers and search engines.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<FieldGroup className="gap-6">
								<Field data-invalid={!!errors.title}>
									<FieldLabel htmlFor="title">Title</FieldLabel>
									<Input
										id="title"
										maxLength={GALLERY_TITLE_MAX}
										placeholder="Scissor work on the floor"
										aria-invalid={!!errors.title}
										{...register('title')}
									/>
									<FieldDescription>
										Short caption shown over the image and in the lightbox.
									</FieldDescription>
									<FieldError errors={[errors.title]} />
								</Field>

								<Field data-invalid={!!errors.alt}>
									<FieldLabel htmlFor="alt">Alt text</FieldLabel>
									<div className="flex items-start gap-2">
										<Textarea
											id="alt"
											rows={3}
											maxLength={GALLERY_ALT_MAX}
											className="min-h-20 resize-y"
											placeholder="A barber shaping a client's haircut with scissors and a comb"
											aria-invalid={!!errors.alt}
											{...register('alt')}
										/>
										<Button
											type="button"
											variant="outline"
											size="icon"
											title="Copy title into alt text"
											aria-label="Copy title into alt text"
											onClick={useTitleAsAlt}
										>
											<IconWand stroke={1.75} />
										</Button>
									</div>
									<FieldDescription>
										Describe what is happening in the photo for SEO and
										accessibility.
									</FieldDescription>
									<FieldError errors={[errors.alt]} />
								</Field>
							</FieldGroup>
						</CardContent>
					</Card>
				</div>

				<aside className="flex flex-col gap-6">
					<Card>
						<CardHeader>
							<CardTitle>Visibility</CardTitle>
							<CardDescription>
								Hidden images stay in the dashboard but are removed from the
								public gallery.
							</CardDescription>
						</CardHeader>
						<CardContent>
							<Field orientation="horizontal">
								<input
									id="hidden"
									type="checkbox"
									className="size-4 shrink-0 rounded border-input accent-primary"
									{...register('hidden')}
								/>
								<div className="flex flex-col gap-1">
									<FieldLabel htmlFor="hidden">Hide from gallery</FieldLabel>
									<FieldDescription>
										Uncheck to publish this photo on the public page.
									</FieldDescription>
								</div>
							</Field>
						</CardContent>
					</Card>

					{serverError ? <AuthAlert message={serverError} /> : null}

					<div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-xs">
						<Button type="submit" className="w-full" disabled={isSubmitting}>
							{isSubmitting
								? 'Saving…'
								: mode === 'edit'
									? 'Save changes'
									: 'Add to gallery'}
						</Button>
						<Button
							type="button"
							variant="outline"
							className="w-full"
							render={<Link to="/dashboard/gallery" />}
						>
							<IconArrowLeft stroke={1.75} />
							Cancel
						</Button>
					</div>
				</aside>
			</div>
		</form>
	);
}
