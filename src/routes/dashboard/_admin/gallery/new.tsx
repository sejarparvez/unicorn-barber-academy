import { IconArrowLeft, IconPhoto } from '@tabler/icons-react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { GalleryImageForm } from '@/components/pages/dashboard/gallery/gallery-image-form';
import { createEmptyGalleryImage } from '@/components/pages/dashboard/gallery/schemas';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute('/dashboard/_admin/gallery/new')({
	head: () => ({
		meta: [
			{ title: 'Upload gallery image | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex' },
		],
	}),
	component: RouteComponent,
});

function RouteComponent() {
	return (
		<div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
			<header className="flex flex-col gap-5 border-border/60 border-b pb-6 sm:flex-row sm:items-end sm:justify-between">
				<div className="flex items-start gap-4">
					<span className="hidden size-11 shrink-0 place-items-center rounded-xl border border-primary/20 bg-primary/10 text-primary sm:grid">
						<IconPhoto className="size-5" stroke={1.75} aria-hidden />
					</span>
					<div>
						<p className="font-semibold text-[11px] text-primary uppercase tracking-[0.24em]">
							Gallery studio
						</p>
						<h1 className="mt-2 font-semibold text-3xl tracking-tight">
							Upload image
						</h1>
						<p className="mt-2 max-w-xl text-pretty text-muted-foreground text-sm">
							Add a photo to the gallery. New images appear at the end until you
							reorder them.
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
				mode="create"
				defaultValues={createEmptyGalleryImage()}
			/>
		</div>
	);
}
