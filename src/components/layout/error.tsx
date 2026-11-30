import { IconAlertTriangle, IconHome, IconRefresh } from '@tabler/icons-react';
import {
	type ErrorComponentProps,
	Link,
	useRouter,
} from '@tanstack/react-router';
import { Button } from '@/components/ui/button';

export default function ErrorPage({ error, reset }: ErrorComponentProps) {
	const router = useRouter();

	return (
		<section
			role="alert"
			aria-labelledby="error-title"
			className="relative isolate flex min-h-[calc(100svh-4rem)] items-center justify-center overflow-hidden px-4 py-20 sm:px-6"
		>
			<div
				aria-hidden="true"
				className="pointer-events-none absolute inset-0 -z-10"
			>
				<div className="absolute top-1/2 left-1/2 size-[34rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/10 blur-[140px]" />
			</div>

			<div className="mx-auto flex w-full max-w-lg flex-col items-center text-center">
				<IconAlertTriangle
					className="size-10 text-primary/70"
					stroke={1.5}
					aria-hidden="true"
				/>
				<p className="mt-6 font-semibold text-[11px] text-primary uppercase tracking-[0.3em]">
					Something went wrong
				</p>
				<h1
					id="error-title"
					className="mt-3 text-balance font-semibold text-3xl tracking-tight sm:text-4xl"
				>
					We couldn&apos;t load this page.
				</h1>
				<p className="mt-4 max-w-md text-muted-foreground text-sm leading-relaxed">
					The connection may have dropped, or the page is temporarily
					unavailable. Try again — your place on the site is saved.
				</p>

				{import.meta.env.DEV ? (
					<pre className="mt-6 max-w-full overflow-x-auto rounded-md bg-muted p-3 text-left text-[11px] text-muted-foreground">
						{error instanceof Error ? error.message : String(error)}
					</pre>
				) : null}

				<div className="mt-8 flex flex-col gap-3 sm:flex-row">
					<Button
						type="button"
						onClick={() => {
							reset();
							void router.invalidate();
						}}
						className="min-h-11"
					>
						<IconRefresh className="size-4" stroke={1.75} aria-hidden="true" />
						Try again
					</Button>
					<Button
						variant="outline"
						className="min-h-11"
						render={<Link to="/" />}
					>
						<IconHome className="size-4" stroke={1.75} aria-hidden="true" />
						Back to home
					</Button>
				</div>
			</div>
		</section>
	);
}
