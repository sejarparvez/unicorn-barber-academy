import {
	createFileRoute,
	Link,
	Outlet,
	redirect,
	useRouterState,
} from '@tanstack/react-router';
import { AppSidebar } from '@/components/layout/dashboard/app-sidebar';
import Footer from '@/components/layout/footer';
import Header from '@/components/layout/header';
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from '@/components/ui/sidebar';

const PAGE_TITLES: Record<string, string> = {
	'/dashboard': 'Overview',
	'/dashboard/account': 'Account',
	'/dashboard/applications': 'Applications',
	'/dashboard/batches': 'Batches',
	'/dashboard/blog': 'Blog',
	'/dashboard/certificates': 'Certificates',
	'/dashboard/enquiries': 'Enquiries',
	'/dashboard/payments': 'Payments',
	'/dashboard/programs': 'Programs',
	'/dashboard/students': 'Students',
	'/dashboard/my-certificates': 'My certificates',
	'/dashboard/my-payments': 'My payments',
	'/dashboard/my-programs': 'My programs',
};

export const Route = createFileRoute('/dashboard')({
	head: () => ({
		meta: [
			{ title: 'Dashboard | Unicorn Barber Training Academy' },
			{ name: 'robots', content: 'noindex, nofollow' },
		],
	}),
	beforeLoad: ({ context, location }) => {
		if (!context.session) {
			throw redirect({
				to: '/auth/signin',
				search: { redirect: location.href },
			});
		}

		return { session: context.session };
	},
	component: RouteComponent,
});

function RouteComponent() {
	const pathname = useRouterState({
		select: (state) => state.location.pathname,
	});
	const segment = pathname.split('/').filter(Boolean).at(-1) ?? '';
	const pageTitle =
		PAGE_TITLES[pathname] ??
		(segment
			.replaceAll('-', ' ')
			.replace(/\b\w/g, (character) => character.toUpperCase()) ||
			'Overview');

	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset>
				<Header />
				<div className="flex h-16 shrink-0 items-center gap-2">
					<div className="flex items-center gap-2 px-4">
						<SidebarTrigger className="-ml-1" />
						<Separator
							orientation="vertical"
							className="mr-2 data-[orientation=vertical]:h-4"
						/>
						<Breadcrumb>
							<BreadcrumbList>
								<BreadcrumbItem className="hidden md:block">
									<BreadcrumbLink render={<Link to="/dashboard" />}>
										Dashboard
									</BreadcrumbLink>
								</BreadcrumbItem>
								<BreadcrumbSeparator className="hidden md:block" />
								<BreadcrumbItem>
									<BreadcrumbPage>{pageTitle}</BreadcrumbPage>
								</BreadcrumbItem>
							</BreadcrumbList>
						</Breadcrumb>
					</div>
				</div>
				<div id="main-content" className="flex-1">
					<Outlet />
				</div>
				<Footer />
			</SidebarInset>
		</SidebarProvider>
	);
}
