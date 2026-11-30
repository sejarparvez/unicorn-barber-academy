import {
	IconBriefcase,
	IconBrush,
	IconMicroscope,
	IconPalette,
	IconRazor,
	IconScissors,
} from '@tabler/icons-react';

export const INSTRUCTOR_FILTERS = [
	'All',
	'Barbering',
	'Beauty & styling',
	'Makeup',
	'Careers',
] as const;

export type InstructorFilter = (typeof INSTRUCTOR_FILTERS)[number];

export type InstructorDepartment = Exclude<InstructorFilter, 'All'>;

/**
 * The academy's teaching areas, described by role rather than by invented
 * individuals. Real, permissioned faculty profiles can replace these entries
 * without changing the shape of the instructor pages.
 */
export type Instructor = {
	slug: string;
	name: string;
	role: string;
	department: InstructorDepartment;
	icon: typeof IconScissors;
	specialties: string[];
	bio: string;
	quote: string;
	credential: string;
	programSlugs: string[];
};

export const INSTRUCTORS: Instructor[] = [
	{
		slug: 'barbering-team',
		name: 'Barbering team',
		role: 'Foundation and fade instructors',
		department: 'Barbering',
		icon: IconScissors,
		specialties: ['Classic cuts', 'Skin fades', 'Straight razor'],
		bio: 'The barbering floor teaches classic cuts and modern fades through supervised, repeated practice on live clients.',
		quote: 'A demonstration counts once a student can repeat it on their own.',
		credential: 'Part of every barbering cohort',
		programSlugs: ['barber-foundation-training'],
	},
	{
		slug: 'fades-and-grooming',
		name: 'Fades & grooming',
		role: 'Barbering instructors',
		department: 'Barbering',
		icon: IconRazor,
		specialties: ['Fades & tapers', 'Beard sculpting', 'Line-ups'],
		bio: 'Detail work gets its own sessions: clean tapers, sharp line-ups and beards that blend without a seam.',
		quote: 'Precision comes from repeating the same cut correctly.',
		credential: 'Part of every barbering cohort',
		programSlugs: ['barber-foundation-training'],
	},
	{
		slug: 'colour-and-styling',
		name: 'Colour & styling',
		role: 'Colour and styling instructors',
		department: 'Beauty & styling',
		icon: IconPalette,
		specialties: ['Colour theory', 'Foiling & toning', 'Bridal styling'],
		bio: 'Colour is taught as a plan students can explain and mix, alongside the styling work that completes the service.',
		quote: 'A colour plan has to make sense to the client before it is mixed.',
		credential: 'Taught across colour and styling programs',
		programSlugs: ['advanced-hair-colour-training', 'advanced-makeup-training'],
	},
	{
		slug: 'skin-and-hair-science',
		name: 'Skin & hair science',
		role: 'Cosmetology instructors',
		department: 'Beauty & styling',
		icon: IconMicroscope,
		specialties: ['Skin & scalp', 'Hair science', 'Salon hygiene'],
		bio: 'Science sessions cover skin and scalp health, hair structure, product chemistry and the hygiene standards a salon needs.',
		quote: 'Knowing why a product works changes how a service is delivered.',
		credential: 'Taught across facial and treatment programs',
		programSlugs: [
			'advanced-facial-training',
			'advanced-hair-treatment-training',
			'advanced-massage-body-grooming-training',
		],
	},
	{
		slug: 'makeup-team',
		name: 'Makeup team',
		role: 'Makeup artistry instructors',
		department: 'Makeup',
		icon: IconBrush,
		specialties: ['Bridal looks', 'Editorial', 'Long-wear finish'],
		bio: 'Makeup sessions build looks from skin preparation upwards, with attention to lighting, longevity and timing.',
		quote: 'A look is finished when it still holds up in the photographs.',
		credential: 'Part of every makeup cohort',
		programSlugs: ['advanced-makeup-training'],
	},
	{
		slug: 'careers-and-placement',
		name: 'Careers & placement',
		role: 'Placement support team',
		department: 'Careers',
		icon: IconBriefcase,
		specialties: ['Portfolios', 'Interviews', 'Salon network'],
		bio: 'Placement support covers portfolio reviews, mock interviews and introductions to salons hiring junior barbers and stylists.',
		quote: 'The portfolio is the first interview, before anyone sits down.',
		credential: 'Support for every graduating cohort',
		programSlugs: [],
	},
];
