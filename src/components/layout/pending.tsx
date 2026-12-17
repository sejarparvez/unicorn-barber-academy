import { Skeleton } from '@/components/ui/skeleton';

/** Lightweight route-level loading state, shaped like a typical content page. */
export default function PendingPage() {
	return (
		<output
			aria-label="Loading page"
			className="container mx-auto block w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-10"
		>
			<span className="sr-only">Loading…</span>
			<div className="flex flex-col items-center gap-4 text-center">
				<Skeleton className="h-3 w-32" />
				<Skeleton className="h-10 w-full max-w-xl" />
				<Skeleton className="h-4 w-full max-w-lg" />
				<Skeleton className="h-4 w-2/3 max-w-md" />
			</div>
			<div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				<Skeleton className="h-48 w-full rounded-2xl" />
				<Skeleton className="h-48 w-full rounded-2xl" />
				<Skeleton className="h-48 w-full rounded-2xl" />
			</div>
		</output>
	);
}
