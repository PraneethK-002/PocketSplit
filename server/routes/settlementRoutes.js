import express from "express";
import protect from "../middleware/authMiddleware.js";
import { createSettlement, getGroupSettlements, deleteSettlement } from "../controllers/settlementController.js";

const router = express.Router();

router.use(protect);
router.get("/group/:groupId", getGroupSettlements);
router.post("/group/:groupId", createSettlement);
router.delete("/:id", deleteSettlement);

export default router;
