import { Router } from "express";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { getUserDetailForAdmin, listUsersForAdmin } from "../services/admin.service.js";

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole("admin"));

adminRouter.get("/users", (_req, res) => {
  res.status(200).json({
    data: listUsersForAdmin(),
    requestId: res.locals.requestId
  });
});

adminRouter.get("/users/:userId", (req, res, next) => {
  try {
    res.status(200).json({
      data: getUserDetailForAdmin(req.params.userId),
      requestId: res.locals.requestId
    });
  } catch (error) {
    next(error);
  }
});
