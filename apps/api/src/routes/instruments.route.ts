import { Router } from "express";
import { listInstruments } from "../services/instruments.service.js";

export const instrumentsRouter = Router();

instrumentsRouter.get("/", (_req, res) => {
  res.status(200).json({
    data: listInstruments(),
    requestId: res.locals.requestId
  });
});
