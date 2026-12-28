/**
 * Error logging without personal data. A failed query carries its parameters in the error message and stack: phone
 * numbers, emails, QR tokens. Only its SQL text and the Postgres error code are written.
 */
interface QueryFailure {
  query: string;
  cause?: { code?: string; constraint?: string; table?: string };
}

const isQueryFailure = (err: unknown): err is Error & QueryFailure =>
  err instanceof Error && typeof (err as Partial<QueryFailure>).query === "string";

export function describeError(err: unknown): unknown {
  if (!isQueryFailure(err)) return err;
  const { code, constraint, table } = err.cause ?? {};
  return { name: err.name, query: err.query, code, constraint, table };
}

export function logError(what: string, err: unknown): void {
  console.error(what, describeError(err));
}
