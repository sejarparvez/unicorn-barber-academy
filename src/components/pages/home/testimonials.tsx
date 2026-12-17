import {
	IconArrowLeft,
	IconArrowRight,
	IconScissors,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	useCarousel,
} from '@/components/ui/carousel';
import { SectionHeading } from './section-heading';

type TrainingPoint = {
	title: string;
	description: string;
};

/**
 * Factual descriptions of how training runs. Real, permissioned student quotes
 * will replace this section when they are available — until then, no invented
 * names or first-person stories are published.
 */
const TRAINING_POINTS: TrainingPoint[] = [
	{
		title: 'Practice on live clients',
		description:
			'Foundation cohorts include supervised work on real clients, not just mannequins.',
	},
	{
		title: 'Instructors who still work the floor',
		description:
			'Demonstrations come from working barbers and stylists, and are repeated until students can do them unaided.',
	},
	{
		title: 'A kit you keep using',
		description:
			'Students train with the same tools they are expected to use in a salon after graduating.',
	},
	{
		title: 'Day and evening cohorts',
		description:
			'The same curriculum runs at different times so training can fit around existing work.',
	},
	{
		title: 'Correction in the moment',
		description:
			'Small classes let instructors catch a mistake during the service, not weeks later.',
	},
	{
		title: 'Colour and styling taught together',
		description:
			'Cuts, colour and styling are taught as one service, the way clients actually book them.',
	},
];

function CarouselControls() {
	const { scrollPrev, scrollNext, canScrollPrev, canScrollNext } =
		useCarousel();

	return (
		<div className="mt-8 flex items-center justify-center gap-3">
			<Button
				variant="outline"
				size="icon"
				onClick={scrollPrev}
				disabled={!canScrollPrev}
				aria-label="Previous training highlight"
				className="rounded-full border-primary/30 text-primary hover:bg-primary/10 hover:text-primary disabled:opacity-30"
			>
				<IconArrowLeft className="size-4" stroke={1.75} />
			</Button>
			<Button
				variant="outline"
				size="icon"
				onClick={scrollNext}
				disabled={!canScrollNext}
				aria-label="Next training highlight"
				className="rounded-full border-primary/30 text-primary hover:bg-primary/10 hover:text-primary disabled:opacity-30"
			>
				<IconArrowRight className="size-4" stroke={1.75} />
			</Button>
		</div>
	);
}

export default function Testimonials() {
	return (
		<section
			aria-labelledby="testimonials-heading"
			className="relative overflow-hidden bg-background py-14 sm:py-20 lg:py-24"
		>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute top-0 left-1/2 size-120 -translate-x-1/2 rounded-full bg-primary/5 blur-[120px]"
			/>

			<div className="container relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
				<SectionHeading
					id="testimonials-heading"
					align="center"
					eyebrow="How we train"
					title={
						<>
							What you&apos;ll actually do in{' '}
							<span className="text-primary">class</span>.
						</>
					}
					description="A practical look at the way each cohort runs, from the first cut to supervised client work."
				/>

				<div className="mt-14">
					<Carousel
						opts={{ align: 'start', loop: false }}
						aria-label="Training highlights"
					>
						<CarouselContent>
							{TRAINING_POINTS.map((point) => (
								<CarouselItem
									key={point.title}
									className="basis-full md:basis-1/2 xl:basis-1/3"
								>
									<Card className="h-full ring-inset transition-colors hover:ring-primary/30">
										<CardContent className="flex h-full flex-col gap-5">
											<IconScissors
												className="size-8 text-primary/40"
												stroke={1.5}
												aria-hidden="true"
											/>
											<h3 className="font-semibold text-lg text-foreground tracking-tight">
												{point.title}
											</h3>
											<p className="flex-1 text-pretty text-foreground/80 text-sm leading-relaxed">
												{point.description}
											</p>
											<span className="font-semibold text-[11px] text-primary uppercase tracking-[0.16em]">
												Inside the academy
											</span>
										</CardContent>
									</Card>
								</CarouselItem>
							))}
						</CarouselContent>

						<CarouselControls />
					</Carousel>
				</div>
			</div>
		</section>
	);
}
