/** Reading the database name out of a MongoDB connection string (the only place it is configured). */

/** Splits `uri` into everything before the database name, the database name and the query string. */
function split(uri: string) {
  const scheme = uri.indexOf("://");
  const from = scheme === -1 ? 0 : scheme + 3;
  const slash = uri.indexOf("/", from);
  const pathAt = slash === -1 ? uri.length : slash;
  const queryAt = uri.indexOf("?", pathAt);
  const end = queryAt === -1 ? uri.length : queryAt;
  return { head: uri.slice(0, pathAt), db: uri.slice(pathAt + 1, end), tail: uri.slice(end) };
}

/** The database a connection string points at, or "" when it names none. */
export function dbName(uri: string) {
  return split(uri).db;
}

/** The same connection string, pointing at the throwaway `<db>_e2e` database used by the e2e suite. */
export function e2eUri(uri: string) {
  const { head, db, tail } = split(uri);
  if (!db) throw new Error(`MONGODB_URI must name a database, e.g. mongodb://127.0.0.1:27017/salonbook (got: ${uri})`);
  return `${head}/${db}_e2e${tail}`;
}
