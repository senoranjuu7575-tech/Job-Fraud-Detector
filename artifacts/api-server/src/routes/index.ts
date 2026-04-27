import { Router, type IRouter } from "express";
import healthRouter from "./health";
import meRouter from "./me";
import analyzeRouter from "./analyze";
import historyRouter from "./history";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(meRouter);
router.use(analyzeRouter);
router.use(historyRouter);
router.use(dashboardRouter);
router.use(adminRouter);

export default router;
