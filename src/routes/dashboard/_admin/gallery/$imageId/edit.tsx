import { IconArrowLeft, IconPhoto } from '@tabler/icons-react';
import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { GalleryImageForm } from '@/components/pages/dashboard/gallery/gallery-image-form';
import { Button } from '@/components/ui/button';
import { getAdminGalleryImage } from '@/server/admin/gallery';

export const Route = createFileRoute('/dashboard/_admin/gallery/$imageId/edit')(
	{
		loader: async ({ params }) => {
			const image = await getAdminGalleryImage({
				data: { id: params.imageId },
			});

			if (!image) {
				throw notFound();
			}

			return image;
		},
		head: () => ({
			meta: [
				{ title: 'Edit gallery image | Unicorn Barber Training Academy' },
				{ name: 'robots', content: 'noindex' },
			],
		}),
		component: RouteComponent,
	},
);

function RouteComponent() {
	const image = Route.useLoaderData();

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
			<header className="flex flex-col gap-5 border-border/60 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
				<div className="flex min-w-0 items-start gap-4">
					<span className="hidden size-11 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary sm:grid">
						<IconPhoto className="size-5" stroke={1.75} aria-hidden />
					</span>
					<div className="min-w-0">
						<p className="font-semibold text-[11px] text-primary uppercase tracking-[0.24em]">
							Gallery studio
						</p>
						<h1 className="mt-2 font-semibold text-3xl tracking-tight">
							Edit image
						</h1>
						<p className="mt-2 max-w-xl truncate text-pretty text-muted-foreground text-sm">
							{image.title}
						</p>
					</div>
				</div>

				<Button
					type="button"
					variant="outline"
					render={<Link to="/dashboard/gallery" />}
				>
					<IconArrowLeft stroke={1.75} />
					All images
				</Button>
			</header>

			<GalleryImageForm
				mode="edit"
				imageId={image.id}
				defaultValues={{
					src: image.src,
					title: image.title,
					alt: image.alt,
					width: image.width,
					height: image.height,
					hidden: image.hidden,
				}}
			/>
		</div>
	);
}
