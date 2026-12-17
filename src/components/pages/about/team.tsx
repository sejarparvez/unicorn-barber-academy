import { IconArrowRight, IconSchool, IconScissors } from '@tabler/icons-react';
import { Link } from '@tanstack/react-router';
import { SectionHeading } from '@/components/pages/home/section-heading';
import { Badge } from '@/components/ui/badge';
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
} from '@/components/ui/card';

/**
 * Teaching areas, not invented individuals. Real permissioned faculty profiles
 * can replace these entries when available.
 */
const FACULTY = [
	{
		name: 'Barbering team',
		role: 'Foundation and fade instructors',
		specialities: ['Classic cuts', 'Fades', 'Straight razor'],
		note: 'Demonstrations are repeated until students can perform each cut unaided on a live client.',
	},
	{
		name: 'Colour & styling team',
		role: 'Colour and styling instructors',
		specialities: ['Colour theory', 'Styling', 'Bridal'],
		note: 'Colour theory is taught as a plan students can explain, mix and stand behind.',
	},
	{
		name: 'Placement support',
		role: 'Careers and admissions',
		specialities: ['Portfolios', 'Interviews', 'Salon network'],
		note: 'Portfolio reviews, mock interviews and introductions to salons hiring junior barbers and stylists.',
	},
];

const INSTRUCTORS_LINK: { label: string; to: string } = {
	label: 'Meet all instructors',
	to: '/instructors',
};

export default function Team() {
	return (
		<section
			aria-labelledby="team-heading"
			className="relative overflow-hidden border-b border-border/60 bg-background py-14 sm:py-20 lg:py-24"
		>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute top-0 left-1/2 size-[32rem] -translate-x-1/2 rounded-full bg-primary/5 blur-[130px]"
			/>

			<div className="container relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
				<div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
					<SectionHeading
						id="team-heading"
						eyebrow="How we teach"
						title={
							<>
								Taught by working{' '}
								<span className="text-primary">professionals</span>.
							</>
						}
						description="Each teaching area is led by working professionals, bringing current salon practice into every class."
					/>

					<Link
						to={INSTRUCTORS_LINK.to}
						className="group inline-flex shrink-0 items-center gap-1.5 font-semibold text-[11px] text-primary uppercase tracking-[0.16em] transition-colors hover:text-primary/80"
					>
						{INSTRUCTORS_LINK.label}
						<IconArrowRight
							className="size-3.5 transition-transform group-hover:translate-x-0.5"
							stroke={1.75}
						/>
					</Link>
				</div>

				<div className="mt-14 grid gap-4 md:grid-cols-3">
					{FACULTY.map((member) => (
						<Card
							key={member.name}
							className="group relative gap-0 overflow-hidden border border-border py-0 transition-all duration-300 hover:-translate-y-1 hover:border-primary/35 hover:shadow-lg hover:shadow-primary/5"
						>
							<span
								aria-hidden="true"
								className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-primary/70 to-transparent opacity-0 transition-opacity group-hover:opacity-100"
							/>

							<CardHeader className="pt-7">
								<div className="flex items-start justify-between gap-4">
									<span
										aria-hidden="true"
										className="flex size-14 items-center justify-center rounded-full border border-primary/30 bg-primary/10 font-semibold text-primary text-sm"
									>
										<IconScissors className="size-5" stroke={1.5} />
									</span>
									<IconScissors
										className="size-4 text-primary/40"
										stroke={1.5}
										aria-hidden="true"
									/>
								</div>

								<div className="mt-5">
									<h3 className="font-semibold text-lg text-foreground tracking-tight transition-colors group-hover:text-primary">
										{member.name}
									</h3>
									<p className="mt-1 text-muted-foreground text-xs leading-relaxed">
										{member.role}
									</p>
								</div>
							</CardHeader>

							<CardContent className="flex flex-1 flex-col pt-5">
								<p className="text-secondary-foreground/80 text-sm leading-relaxed">
									{member.note}
								</p>

								<ul className="mt-5 flex flex-wrap gap-1.5">
									{member.specialities.map((speciality) => (
										<li key={speciality}>
											<Badge
												variant="outline"
												className="text-[11px] text-muted-foreground uppercase tracking-[0.14em] sm:text-[11px]"
											>
												{speciality}
											</Badge>
										</li>
									))}
								</ul>
							</CardContent>

							<CardFooter className="mt-auto border-border/60 border-t pt-4 pb-6">
								<span className="inline-flex items-center gap-2 text-[11px] text-muted-foreground uppercase tracking-[0.18em]">
									<IconSchool
										className="size-3.5 text-primary/70"
										stroke={1.75}
										aria-hidden="true"
									/>
									Faculty
								</span>
							</CardFooter>
						</Card>
					))}
				</div>
			</div>
		</section>
	);
}
