import { createFileRoute } from '@tanstack/react-router';
import GalleryCta from '@/components/pages/gallery/cta';
import GalleryGrid from '@/components/pages/gallery/grid';
import {
	breadcrumbSchema,
	imageGallerySchema,
	webPageSchema,
} from '@/lib/schema';
import { pageSeo } from '@/lib/seo';
import { getGalleryImages } from '@/server/gallery';

const TITLE = 'Craft Preview & Gallery | Unicorn Barber Academy, Dhaka';
const DESCRIPTION =
	'Browse barbering, styling, colour and makeup work from the floor at Unicorn Barber Training Academy in Banasree, Dhaka.';

export const Route = createFileRoute('/_public/gallery')({
	loader: () => getGalleryImages(),
	head: ({ loaderData }) => {
		const images = loaderData ?? [];
		const breadcrumb = breadcrumbSchema([
			{ name: 'Home', path: '/' },
			{ name: 'Gallery', path: '/gallery' },
		]);
		const seo = pageSeo({
			title: TITLE,
			description: DESCRIPTION,
			path: '/gallery',
			keywords: [
				'barbering gallery Dhaka',
				'styling and makeup gallery',
				'crafts taught at Unicorn Academy',
			],
			jsonLd: [
				webPageSchema({
					type: 'CollectionPage',
					name: TITLE,
					description: DESCRIPTION,
					path: '/gallery',
					breadcrumb,
				}),
				...(images.length > 0 ? [imageGallerySchema(images, '/gallery')] : []),
			],
		});

		return {
			...seo,
			links: [
				...seo.links,
				{ rel: 'preconnect', href: 'https://res.cloudinary.com' },
				{ rel: 'dns-prefetch', href: 'https://res.cloudinary.com' },
			],
		};
	},
	component: Gallery,
});

function Gallery() {
	const images = Route.useLoaderData();
	const backdrop = images[0] ?? null;

	return (
		<main>
			<GalleryGrid images={images} />
			<GalleryCta backdrop={backdrop} />
		</main>
	);
}
