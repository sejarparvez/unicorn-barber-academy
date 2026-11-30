import { Prisma } from '../../prisma/generated/prisma/client';

/**
 * Maps known database errors to stable, user-safe messages. Unexpected errors
 * are logged server-side and returned as a generic fallback, so raw Prisma
 * details never reach a toast.
 */
export function toDomainError(error: unknown, fallback: string): Error {
	if (error instanceof Prisma.PrismaClientKnownRequestError) {
		switch (error.code) {
			case 'P2002':
				return new Error('A record with these details already exists.');
			case 'P2025':
				return new Error('That record no longer exists. Please refresh.');
			case 'P2003':
				return new Error('This record is still in use and cannot be changed.');
			default:
				console.error('[server] Unmapped Prisma error:', error);
				return new Error(fallback);
		}
	}

	console.error('[server] Unexpected error:', error);
	return error instanceof Error ? error : new Error(fallback);
}
