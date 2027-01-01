import { Router } from "express";
import {
  generateSparkMagic,
  generateSparkReflection,
  generateSparkWrapped,
  getSparkMagicUsage,
} from "../controllers/sparkController";
import {
  requireVerifiedEmail,
  verifyFirebaseToken,
} from "../middlewares/verifyFirebaseToken";

const router = Router();

router.get("/magic/usage", verifyFirebaseToken, getSparkMagicUsage);
router.post(
  "/magic",
  verifyFirebaseToken,
  requireVerifiedEmail,
  generateSparkMagic,
);
router.post(
  "/reflection",
  verifyFirebaseToken,
  requireVerifiedEmail,
  generateSparkReflection,
);
router.post(
  "/wrapped",
  verifyFirebaseToken,
  requireVerifiedEmail,
  generateSparkWrapped,
);

export default router;
