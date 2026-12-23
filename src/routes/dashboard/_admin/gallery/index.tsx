import { IconPhoto } from '@tabler/icons-react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { GalleryImagesTable } from '@/components/pages/dashboard/gallery/gallery-images-table';
import { Button } from '@/components/ui/button';
import { getAdminGalleryImages } from '@/server/admin/gallery';

export const Route = createFileRoute('/dashboard/_admin/gallery/')({
	loader: () => getAdminGalleryImages(),
	head: () => ({
		meta: [
			{ title: 'Gallery | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex' },
		],
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const images = Route.useLoaderData();

	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 rounded-2xl border border-border/60 bg-background p-4 sm:p-6">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<h1 className="font-semibold text-2xl tracking-tight">Gallery</h1>
					<p className="text-muted-foreground text-sm">
						Upload photos, set their order and control what appears on the
						public gallery.
					</p>
				</div>

				<Button render={<Link to="/dashboard/gallery/new" />}>
					<IconPhoto stroke={1.75} />
					Upload image
				</Button>
			</div>

			<GalleryImagesTable images={images} />
		</div>
	);
}
