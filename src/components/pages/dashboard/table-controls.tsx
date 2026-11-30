import { IconArrowLeft, IconArrowRight, IconSearch } from '@tabler/icons-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';

export type SortColumn<T> = {
	key: string;
	label: string;
	value: (row: T) => string | number;
	className?: string;
};

const PAGE_SIZE = 10;

/**
 * Client-side search, sort and pagination for admin tables. All admin loaders
 * already return the full list, so this avoids a server/route rewrite. Revisit
 * with server-side pagination if a collection grows past a few hundred rows.
 */
export function useTableControls<T>(
	rows: T[],
	{
		searchText,
		columns,
		initialSort,
	}: {
		searchText: (row: T) => string[];
		columns: SortColumn<T>[];
		initialSort?: { key: string; direction: 'asc' | 'desc' };
	},
) {
	const [query, setQuery] = useState('');
	const [sort, setSort] = useState(
		initialSort ?? { key: '', direction: 'asc' as const },
	);
	const [page, setPage] = useState(1);

	const filtered = useMemo(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) {
			return rows;
		}
		return rows.filter((row) =>
			searchText(row).some((value) => value.toLowerCase().includes(needle)),
		);
	}, [rows, query, searchText]);

	const sorted = useMemo(() => {
		const column = columns.find((item) => item.key === sort.key);
		if (!column) {
			return filtered;
		}
		return [...filtered].sort((a, b) => {
			const left = column.value(a);
			const right = column.value(b);
			const result =
				typeof left === 'number' && typeof right === 'number'
					? left - right
					: String(left).localeCompare(String(right));
			return sort.direction === 'asc' ? result : -result;
		});
	}, [filtered, sort, columns]);

	const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
	const currentPage = Math.min(page, pageCount);
	const visible = sorted.slice(
		(currentPage - 1) * PAGE_SIZE,
		currentPage * PAGE_SIZE,
	);

	const toggleSort = (key: string) => {
		setSort((current) => ({
			key,
			direction:
				current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
		}));
		setPage(1);
	};

	const updateQuery = (value: string) => {
		setQuery(value);
		setPage(1);
	};

	return {
		query,
		updateQuery,
		sort,
		toggleSort,
		page: currentPage,
		setPage,
		pageCount,
		visible,
		total: sorted.length,
	};
}

export function TableToolbar({
	query,
	onQueryChange,
	count,
	placeholder,
}: {
	query: string;
	onQueryChange: (value: string) => void;
	count: number;
	placeholder: string;
}) {
	return (
		<div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
			<label className="relative flex-1 sm:max-w-xs">
				<span className="sr-only">Search {placeholder.toLowerCase()}</span>
				<IconSearch
					className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
					aria-hidden="true"
				/>
				<input
					type="search"
					value={query}
					onChange={(event) => onQueryChange(event.target.value)}
					placeholder={placeholder}
					className="h-11 w-full rounded-md border border-input bg-transparent pr-3 pl-9 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9 md:text-sm"
				/>
			</label>
			<span className="text-muted-foreground text-xs tabular-nums">
				{count} {count === 1 ? 'result' : 'results'}
			</span>
		</div>
	);
}

export function TablePagination({
	page,
	pageCount,
	onPageChange,
}: {
	page: number;
	pageCount: number;
	onPageChange: (page: number) => void;
}) {
	if (pageCount <= 1) {
		return null;
	}

	return (
		<nav
			aria-label="Table pages"
			className="mt-3 flex items-center justify-between gap-2"
		>
			<Button
				variant="outline"
				size="sm"
				disabled={page <= 1}
				onClick={() => onPageChange(page - 1)}
				className="min-h-11"
			>
				<IconArrowLeft className="size-4" stroke={1.75} aria-hidden="true" />
				Previous
			</Button>
			<span className="text-muted-foreground text-xs tabular-nums">
				Page {page} of {pageCount}
			</span>
			<Button
				variant="outline"
				size="sm"
				disabled={page >= pageCount}
				onClick={() => onPageChange(page + 1)}
				className="min-h-11"
			>
				Next
				<IconArrowRight className="size-4" stroke={1.75} aria-hidden="true" />
			</Button>
		</nav>
	);
}

export function SortableHeader<T>({
	column,
	sort,
	onSort,
}: {
	column: SortColumn<T>;
	sort: { key: string; direction: 'asc' | 'desc' };
	onSort: (key: string) => void;
}) {
	const active = sort.key === column.key;
	return (
		<th
			scope="col"
			className={column.className ?? 'px-4 py-3'}
			aria-sort={
				active
					? sort.direction === 'asc'
						? 'ascending'
						: 'descending'
					: 'none'
			}
		>
			<button
				type="button"
				onClick={() => onSort(column.key)}
				className="inline-flex min-h-11 items-center gap-1 text-left uppercase hover:text-primary"
			>
				{column.label}
				<span aria-hidden="true" className="text-[10px]">
					{active ? (sort.direction === 'asc' ? '↑' : '↓') : ''}
				</span>
			</button>
		</th>
	);
}
