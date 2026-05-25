/**
 * True when a Prisma write failed because of a unique-constraint violation
 * (error code P2002). Lets toggle/create handlers stay idempotent under
 * concurrent requests instead of surfacing a raw Prisma error to the client.
 */
export function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === "P2002"
  );
}
