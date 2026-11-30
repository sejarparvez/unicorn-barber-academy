import { createFileRoute } from '@tanstack/react-router';
import GalleryCta from '@/components/pages/gallery/cta';
import GalleryGrid from '@/components/pages/gallery/grid';
import { breadcrumbSchema, webPageSchema } from '@/lib/schema';
import { pageSeo } from '@/lib/seo';
import { getProgramOptions } from '@/server/programs';

const TITLE = 'Craft Preview & Gallery | Unicorn Barber Academy, Dhaka';
const DESCRIPTION =
	'Browse a preview of the barbering, styling, colour and makeup work taught at Unicorn Barber Training Academy in Banasree, Dhaka. Preview imagery is sourced from Unsplash.';

export const Route = createFileRoute('/_public/gallery')({
	loader: () => getProgramOptions(),
	head: () => {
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
				'styling and makeup preview',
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
			],
		});

		return {
			...seo,
			links: [
				...seo.links,
				// Gallery previews are served from Unsplash's imgix CDN.
				{ rel: 'preconnect', href: 'https://images.unsplash.com' },
				{ rel: 'dns-prefetch', href: 'https://images.unsplash.com' },
			],
		};
	},
	component: Gallery,
});

function Gallery() {
	const programs = Route.useLoaderData();

	return (
		<main>
			<GalleryGrid programs={programs} />
			<GalleryCta />
		</main>
	);
}
