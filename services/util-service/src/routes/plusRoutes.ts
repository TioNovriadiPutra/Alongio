import { Router } from "express";
import {
  activateSandboxPlus,
  cancelSandboxPlus,
  restorePlus,
  syncCouplePlus,
} from "../controllers/plusController";
import { verifyFirebaseToken } from "../middlewares/verifyFirebaseToken";

const router = Router();

router.post("/sandbox/activate", verifyFirebaseToken, activateSandboxPlus);
router.post("/sandbox/cancel", verifyFirebaseToken, cancelSandboxPlus);
router.post("/sync-couple", verifyFirebaseToken, syncCouplePlus);
router.post("/restore", verifyFirebaseToken, restorePlus);

export default router;
