import { IconMaximize } from '@tabler/icons-react';
import { Image } from '@unpic/react';
import { useState } from 'react';
import { SectionHeading } from '@/components/pages/home/section-heading';
import { Badge } from '@/components/ui/badge';
import GalleryLightbox from './lightbox';
import type { GalleryImage } from './types';

export default function GalleryGrid({ images }: { images: GalleryImage[] }) {
	const [activeIndex, setActiveIndex] = useState<number | null>(null);
	const lightboxIndex =
		activeIndex !== null && activeIndex < images.length ? activeIndex : null;

	return (
		<section
			id="gallery"
			aria-labelledby="gallery-heading"
			className="section-light relative scroll-mt-24 overflow-hidden border-y border-border/60 bg-background py-14 sm:py-20 lg:py-24"
		>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute -top-24 right-0 size-[26rem] rounded-full bg-primary/5 blur-[120px]"
			/>

			<div className="container relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
				<div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
					<SectionHeading
						id="gallery-heading"
						as="h1"
						eyebrow="The crafts"
						title={
							<>
								A preview of what we <span className="text-primary">teach</span>
								.
							</>
						}
						description="Barbering, styling, colour and makeup work from the academy floor. Open any frame to see it full size."
					/>

					{images.length > 0 ? (
						<Badge
							variant="outline"
							className="shrink-0 self-start border-primary/30 text-[10px] sm:text-[11px] text-primary tracking-[0.18em] sm:self-auto"
						>
							{images.length} FRAMES
						</Badge>
					) : null}
				</div>

				{images.length === 0 ? (
					<div className="mt-12 rounded-xl border border-border/70 border-dashed bg-muted/20 px-6 py-16 text-center">
						<p className="font-medium text-foreground text-sm">
							No gallery photos yet.
						</p>
						<p className="mt-1 text-muted-foreground text-sm">
							Check back soon for a look at the work coming off our floor.
						</p>
					</div>
				) : (
					/* CSS masonry: images keep their native proportions instead of being
					   cropped into a uniform grid. */
					<ul className="mt-12 columns-1 gap-4 sm:columns-2 lg:columns-3">
						{images.map((image, index) => (
							<li key={image.id} className="mb-4 break-inside-avoid">
								<button
									type="button"
									onClick={() => setActiveIndex(index)}
									aria-label={`Open larger image: ${image.title}`}
									aria-haspopup="dialog"
									className="group/gallery relative block w-full overflow-hidden rounded-xl border border-border bg-muted text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
								>
									<Image
										src={image.src}
										alt={image.alt}
										layout="constrained"
										width={image.width}
										height={image.height}
										sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
										className="h-auto w-full object-cover transition-transform duration-700 group-hover/gallery:scale-[1.04]"
									/>

									<span
										aria-hidden="true"
										className="absolute inset-0 bg-linear-to-t from-black/85 via-black/25 to-transparent"
									/>

									<span className="absolute inset-x-0 bottom-0 p-4">
										<span className="font-semibold text-[13px] text-white leading-snug">
											{image.title}
										</span>
									</span>

									<span
										aria-hidden="true"
										className="absolute top-3 right-3 flex size-8 items-center justify-center rounded-full border border-white/20 bg-black/35 text-white opacity-100 backdrop-blur transition-opacity duration-300 sm:opacity-0 sm:group-hover/gallery:opacity-100 sm:group-focus-visible/gallery:opacity-100"
									>
										<IconMaximize className="size-3.5" stroke={1.75} />
									</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</div>

			<GalleryLightbox
				images={images}
				index={lightboxIndex}
				onIndexChange={setActiveIndex}
				onClose={() => setActiveIndex(null)}
			/>
		</section>
	);
}
