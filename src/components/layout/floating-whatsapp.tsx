import { IconBrandWhatsapp } from '@tabler/icons-react';
import { SITE } from '@/lib/site';

const MESSAGE =
	"Hello, I'd like to know more about courses at Unicorn Barber Training Academy.";

export function FloatingWhatsApp() {
	const href = `https://wa.me/${SITE.contact.whatsapp}?text=${encodeURIComponent(MESSAGE)}`;

	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			aria-label="Chat with admissions on WhatsApp"
			title="Chat with admissions on WhatsApp"
			className="group fixed right-4 bottom-4 z-40 inline-flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/25 transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none motion-reduce:hover:scale-100 sm:right-6 sm:bottom-6"
		>
			<span
				aria-hidden="true"
				className="pointer-events-none absolute right-full mr-3 hidden rounded-md border border-border bg-background px-3 py-1.5 font-medium text-foreground text-xs whitespace-nowrap opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block"
			>
				Chat on WhatsApp
			</span>
			<IconBrandWhatsapp className="size-7" stroke={1.75} aria-hidden="true" />
		</a>
	);
}
