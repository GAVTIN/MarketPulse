import type { ErrorRequestHandler } from "express";
import { HttpError } from "../errors/http-error.js";

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message
      },
      requestId: res.locals.requestId
    });
  }

  console.error(err);

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong"
    },
    requestId: res.locals.requestId
  });
};
