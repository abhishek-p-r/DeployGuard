import { validationResult } from 'express-validator';
import { ApiError } from '../utils/apiResponse.js';

export function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, errors[0].message, errors));
  }
  next();
}
