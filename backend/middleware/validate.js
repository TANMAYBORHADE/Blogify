// validate(schema, source) returns Express middleware that checks req[source]
// (usually "body" or "query") against a zod schema.
//
// - On failure: responds 400 with { message, errors } and the route never runs.
// - On success: replaces req[source] with the PARSED data, so the route only
//   ever sees trimmed, typed values and defaults (for example tags -> []).
export default function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));
      const [first] = errors;
      return res.status(400).json({
        message: `${first.field}: ${first.message}`,
        errors,
      });
    }

    req[source] = result.data;
    return next();
  };
}
