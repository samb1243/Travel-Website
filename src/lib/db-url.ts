// Postgres connection strings from Neon end in "sslmode=require". The pg
// driver currently treats that as "verify-full" (encrypted, and the server's
// certificate is checked), warns on every start that a future version will
// give it libpq's weaker meaning (encrypted, certificate not checked), and
// suggests asking for "verify-full" explicitly. This does that, so the
// connection stays fully verified through that upgrade and the warning stops.
// Pure (unit-tested).

const WEAKER = /([?&])sslmode=(prefer|require|verify-ca)(?=&|#|$)/i;

export function withVerifiedSsl(connectionString: string): string {
  // Someone who opted into libpq's own meanings on purpose keeps them
  if (/[?&]uselibpqcompat=true(?=&|#|$)/i.test(connectionString)) return connectionString;
  return connectionString.replace(WEAKER, "$1sslmode=verify-full");
}
