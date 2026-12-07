import express from "express";
import protect from "../middleware/authMiddleware.js";
import { createExpense, getGroupExpenses, deleteExpense } from "../controllers/expenseController.js";

const router = express.Router();

router.use(protect);
router.post("/", createExpense);
router.get("/group/:groupId", getGroupExpenses);
router.delete("/:id", deleteExpense);

export default router;
