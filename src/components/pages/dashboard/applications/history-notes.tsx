import { IconHistory, IconNote, IconTrash } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { formatDateTime } from '@/lib/format';
import {
	addEnrollmentNote,
	deleteEnrollmentNote,
	type EnrollmentEventView,
	type EnrollmentNoteView,
	getEnrollmentEvents,
	getEnrollmentNotes,
} from '@/server/admin/notes';

export function HistoryAndNotes({ enrollmentId }: { enrollmentId: string }) {
	const [events, setEvents] = useState<EnrollmentEventView[]>([]);
	const [notes, setNotes] = useState<EnrollmentNoteView[]>([]);
	const [body, setBody] = useState('');
	const [pending, setPending] = useState(false);

	const refresh = useCallback(async () => {
		const [eventRows, noteRows] = await Promise.all([
			getEnrollmentEvents({ data: { enrollmentId } }),
			getEnrollmentNotes({ data: { enrollmentId } }),
		]);
		setEvents(eventRows);
		setNotes(noteRows);
	}, [enrollmentId]);

	useEffect(() => {
		void refresh().catch(() =>
			toast.error('Could not load application history.'),
		);
	}, [refresh]);

	async function addNote() {
		setPending(true);
		try {
			await addEnrollmentNote({ data: { enrollmentId, body } });
			setBody('');
			await refresh();
			toast.success('Note added.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not add the note.',
			);
		} finally {
			setPending(false);
		}
	}

	async function removeNote(id: string) {
		try {
			await deleteEnrollmentNote({ data: { id, enrollmentId } });
			await refresh();
			toast.success('Note deleted.');
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : 'Could not delete the note.',
			);
		}
	}

	return (
		<div className="grid gap-6 lg:grid-cols-2">
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconHistory className="size-5 text-primary" stroke={1.75} />
						Decision history
					</CardTitle>
				</CardHeader>
				<CardContent>
					{events.length === 0 ? (
						<p className="text-muted-foreground text-sm">
							No status changes recorded yet.
						</p>
					) : (
						<ul className="flex flex-col gap-3">
							{events.map((event) => (
								<li key={event.id} className="border-border/60 border-l-2 pl-3">
									<div className="flex flex-wrap items-center gap-2">
										<Badge variant="outline">
											{event.fromStatus ?? 'new'} → {event.toStatus}
										</Badge>
										<span className="text-muted-foreground text-xs">
											{formatDateTime(event.createdAt)}
										</span>
									</div>
									{event.reason ? (
										<p className="mt-1 text-sm">{event.reason}</p>
									) : null}
									<p className="text-muted-foreground text-[11px]">
										{event.actorName ?? 'Admin'}
									</p>
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<IconNote className="size-5 text-primary" stroke={1.75} />
						Team notes
					</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col gap-4">
					<div className="flex flex-col gap-2">
						<Textarea
							aria-label="New team note"
							value={body}
							onChange={(event) => setBody(event.target.value)}
							placeholder="e.g. called parent, documents promised by Friday"
						/>
						<Button
							type="button"
							size="sm"
							className="min-h-11 self-start"
							disabled={pending || body.trim().length < 2}
							onClick={() => void addNote()}
						>
							Add note
						</Button>
					</div>
					{notes.length === 0 ? (
						<p className="text-muted-foreground text-sm">No notes yet.</p>
					) : (
						<ul className="flex flex-col gap-3">
							{notes.map((note) => (
								<li
									key={note.id}
									className="rounded-lg border border-border/60 p-3"
								>
									<p className="text-sm">{note.body}</p>
									<div className="mt-2 flex items-center justify-between gap-2">
										<span className="text-muted-foreground text-[11px]">
											{note.authorName ?? 'Admin'} ·{' '}
											{formatDateTime(note.createdAt)}
										</span>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label="Delete note"
											onClick={() => void removeNote(note.id)}
										>
											<IconTrash className="size-4" stroke={1.75} />
										</Button>
									</div>
								</li>
							))}
						</ul>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
