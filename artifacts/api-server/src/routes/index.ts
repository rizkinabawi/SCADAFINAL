import { Router, type IRouter } from "express";
import healthRouter from "./health";
import simulationRouter from "./simulation";
import quizRouter from "./quiz";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/simulation", simulationRouter);
router.use("/quiz", quizRouter);

export default router;
