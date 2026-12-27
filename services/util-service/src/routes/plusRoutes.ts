import { Router } from "express";
import {
  activateSandboxPlus,
  cancelSandboxPlus,
  restorePlus,
  syncCouplePlus,
} from "../controllers/plusController";
import {
  requireVerifiedEmail,
  verifyFirebaseToken,
} from "../middlewares/verifyFirebaseToken";

const router = Router();

router.post(
  "/sandbox/activate",
  verifyFirebaseToken,
  requireVerifiedEmail,
  activateSandboxPlus,
);
router.post(
  "/sandbox/cancel",
  verifyFirebaseToken,
  requireVerifiedEmail,
  cancelSandboxPlus,
);
router.post("/sync-couple", verifyFirebaseToken, syncCouplePlus);
router.post("/restore", verifyFirebaseToken, restorePlus);

export default router;
