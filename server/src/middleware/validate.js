/**
 * Middleware factory that validates req[source] against a Zod schema
 * and replaces req[source] with the parsed/sanitized data.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const parsed = schema.parse(req[source]);
    if (source === 'query' && req.query && typeof req.query === 'object') {
      for (const key of Object.keys(req.query)) {
        delete req.query[key];
      }
      Object.assign(req.query, parsed);
    } else {
      req[source] = parsed;
    }
    next();
  };
}
