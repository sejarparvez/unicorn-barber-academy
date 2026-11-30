import { Prisma } from '../../prisma/generated/prisma/client';

/**
 * Retries a create when a generated, unique value collides with a concurrent
 * request. The generator runs again on every attempt so the next value is used.
 */
export async function withUniqueRetry<T>(
	generate: () => Promise<string>,
	create: (value: string) => Promise<T>,
	attempts = 5,
): Promise<T> {
	for (let attempt = 1; attempt <= attempts; attempt += 1) {
		const value = await generate();
		try {
			return await create(value);
		} catch (error) {
			const isConflict =
				error instanceof Prisma.PrismaClientKnownRequestError &&
				error.code === 'P2002';
			if (!isConflict || attempt === attempts) {
				throw error;
			}
		}
	}

	throw new Error('Could not allocate a unique number. Please try again.');
}

/** Retries a serializable transaction aborted by a concurrent write. */
export async function withTransactionRetry<T>(
	run: () => Promise<T>,
	attempts = 4,
): Promise<T> {
	for (let attempt = 1; attempt <= attempts; attempt += 1) {
		try {
			return await run();
		} catch (error) {
			const isRetryable =
				error instanceof Prisma.PrismaClientKnownRequestError &&
				(error.code === 'P2034' || error.code === 'P2002');
			if (!isRetryable || attempt === attempts) {
				throw error;
			}
		}
	}

	throw new Error('This action could not be completed. Please try again.');
}
