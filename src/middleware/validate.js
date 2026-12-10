import { AppError } from '../utils/appError.js';

function formatIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'root',
    message: issue.message,
  }));
}

export function validate(schemas) {
  return (req, _res, next) => {
    req.validated = {};

    for (const target of ['params', 'query', 'body']) {
      const schema = schemas[target];
      if (!schema) continue;

      const result = schema.safeParse(req[target]);
      if (!result.success) {
        return next(
          new AppError(400, 'Request validation failed', 'VALIDATION_ERROR', formatIssues(result.error.issues)),
        );
      }

      req.validated[target] = result.data;
    }

    next();
  };
}
