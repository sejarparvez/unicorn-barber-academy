import {
	IconArrowDown,
	IconArrowUp,
	IconEye,
	IconEyeOff,
	IconPencil,
	IconTrash,
} from '@tabler/icons-react';
import { Link, useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import type { AdminGalleryImage } from '@/components/pages/gallery/types';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	deleteGalleryImage,
	reorderGalleryImages,
	setGalleryImageHidden,
} from '@/server/admin/gallery';
import { TableToolbar } from '../table-controls';

export function GalleryImagesTable({
	images,
}: {
	images: AdminGalleryImage[];
}) {
	const router = useRouter();
	const [query, setQuery] = useState('');
	const [pendingId, setPendingId] = useState<string | null>(null);
	const [deleteId, setDeleteId] = useState<string | null>(null);

	const visible = query.trim()
		? images.filter((image) =>
				[image.title, image.alt].some((value) =>
					value.toLowerCase().includes(query.trim().toLowerCase()),
				),
			)
		: images;

	async function run(
		action: () => Promise<unknown>,
		success: string,
		failure: string,
	): Promise<boolean> {
		setPendingId('*');
		try {
			await action();
			await router.invalidate();
			toast.success(success);
			return true;
		} catch (error) {
			toast.error(error instanceof Error ? error.message : failure);
			return false;
		} finally {
			setPendingId(null);
		}
	}

	async function move(imageId: string, direction: -1 | 1) {
		const index = images.findIndex((image) => image.id === imageId);
		const target = index + direction;
		if (index < 0 || target < 0 || target >= images.length) {
			return;
		}

		const orderedIds = images.map((image) => image.id);
		[orderedIds[index], orderedIds[target]] = [
			orderedIds[target],
			orderedIds[index],
		];

		await run(
			() => reorderGalleryImages({ data: { orderedIds } }),
			'Gallery order updated.',
			'Could not reorder the gallery.',
		);
	}

	if (images.length === 0) {
		return (
			<div className="rounded-xl border border-border/70 border-dashed bg-muted/20 px-6 py-16 text-center">
				<p className="font-medium text-sm">No gallery photos yet.</p>
				<p className="mt-1 text-muted-foreground text-sm">
					Upload your first image to start building the public gallery.
				</p>
			</div>
		);
	}

	return (
		<>
			<TableToolbar
				query={query}
				onQueryChange={setQuery}
				count={visible.length}
				placeholder="Search gallery"
			/>

			<div className="overflow-x-auto rounded-xl border border-border/70">
				<table className="admin-table w-full min-w-[820px] text-left text-sm">
					<thead className="border-border/60 border-b bg-muted/40 font-medium text-[11px] text-muted-foreground uppercase tracking-[0.14em]">
						<tr>
							<th className="px-4 py-3">Order</th>
							<th className="px-4 py-3">Photo</th>
							<th className="px-4 py-3">Visibility</th>
							<th className="px-4 py-3 text-right">Actions</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-border/60">
						{visible.map((image) => {
							const index = images.findIndex((row) => row.id === image.id);
							const isPending = pendingId !== null;

							return (
								<tr
									key={image.id}
									className="transition-colors hover:bg-muted/30"
								>
									<td
										className="px-4 py-4 font-mono text-muted-foreground text-xs tabular-nums"
										data-label="Order"
									>
										{String(index + 1).padStart(2, '0')}
									</td>
									<td className="px-4 py-4" data-label="Photo">
										<div className="flex items-center gap-3">
											<img
												src={image.src}
												alt=""
												className="size-14 shrink-0 rounded-md border border-border bg-muted object-cover"
											/>
											<div className="flex min-w-0 flex-col gap-0.5">
												<span className="truncate font-medium text-foreground">
													{image.title}
												</span>
												<span className="truncate text-muted-foreground text-xs">
													{image.alt}
												</span>
												<span className="font-mono text-muted-foreground text-[11px]">
													{image.width} × {image.height}
												</span>
											</div>
										</div>
									</td>
									<td className="px-4 py-4" data-label="Visibility">
										<Badge
											variant="outline"
											className={
												image.hidden
													? 'text-muted-foreground'
													: 'border-primary/30 text-primary'
											}
										>
											{image.hidden ? 'Hidden' : 'Visible'}
										</Badge>
									</td>
									<td className="px-4 py-4" data-label="Actions">
										<div className="flex items-center justify-end gap-1">
											<Button
												variant="ghost"
												size="icon-sm"
												disabled={isPending || index === 0}
												onClick={() => void move(image.id, -1)}
												aria-label={`Move ${image.title} up`}
												title="Move up"
											>
												<IconArrowUp stroke={1.75} />
											</Button>
											<Button
												variant="ghost"
												size="icon-sm"
												disabled={isPending || index === images.length - 1}
												onClick={() => void move(image.id, 1)}
												aria-label={`Move ${image.title} down`}
												title="Move down"
											>
												<IconArrowDown stroke={1.75} />
											</Button>

											<Button
												variant="outline"
												size="sm"
												render={
													<Link
														to="/dashboard/gallery/$imageId/edit"
														params={{ imageId: image.id }}
													/>
												}
											>
												<IconPencil stroke={1.75} />
												Edit
											</Button>

											<Button
												variant="ghost"
												size="icon-sm"
												disabled={isPending}
												onClick={() =>
													void run(
														() =>
															setGalleryImageHidden({
																data: {
																	id: image.id,
																	hidden: !image.hidden,
																},
															}),
														image.hidden
															? 'Image shown on the gallery.'
															: 'Image hidden from the gallery.',
														'Could not update visibility.',
													)
												}
												aria-label={image.hidden ? 'Show image' : 'Hide image'}
												title={image.hidden ? 'Show image' : 'Hide image'}
											>
												{image.hidden ? (
													<IconEye stroke={1.75} />
												) : (
													<IconEyeOff stroke={1.75} />
												)}
											</Button>

											<AlertDialog
												open={deleteId === image.id}
												onOpenChange={(open) => {
													if (!open) {
														setDeleteId(null);
													}
												}}
											>
												<Button
													variant="ghost"
													size="icon-sm"
													className="text-destructive hover:bg-destructive/10 hover:text-destructive"
													disabled={isPending}
													onClick={() => setDeleteId(image.id)}
													aria-label="Delete image"
													title="Delete image"
												>
													<IconTrash stroke={1.75} />
												</Button>
												<AlertDialogContent>
													<AlertDialogHeader>
														<AlertDialogTitle>
															Delete “{image.title}”?
														</AlertDialogTitle>
														<AlertDialogDescription>
															This permanently removes the image from the
															dashboard and the public gallery. This action
															cannot be undone.
														</AlertDialogDescription>
													</AlertDialogHeader>
													<AlertDialogFooter>
														<AlertDialogCancel disabled={isPending}>
															Cancel
														</AlertDialogCancel>
														<AlertDialogAction
															onClick={(event) => {
																event.preventDefault();
																void run(
																	() =>
																		deleteGalleryImage({
																			data: { id: image.id },
																		}),
																	'Image deleted.',
																	'Could not delete the image.',
																).then((ok) => {
																	if (ok) {
																		setDeleteId(null);
																	}
																});
															}}
															disabled={isPending}
															className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
														>
															{isPending ? 'Deleting…' : 'Delete image'}
														</AlertDialogAction>
													</AlertDialogFooter>
												</AlertDialogContent>
											</AlertDialog>
										</div>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>

			{visible.length === 0 ? (
				<p className="py-10 text-center text-muted-foreground text-sm">
					No gallery images match this search.
				</p>
			) : null}
		</>
	);
}
