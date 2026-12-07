import Expense from "../models/Expense.js";
import Group from "../models/Group.js";
import calculateSplit from "../utils/calculateSplit.js";

export async function createExpense(req, res) {
  try {
    const { groupId, description, amount, paidBy, participants, splitType, percentages, exactAmounts, category } = req.body;
    
    if (!description?.trim()) {
      return res.status(400).json({ success: false, message: "Expense description is required" });
    }

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    // Check caller is a group member
    if (!group.members.some(m => m.user.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: "Not a group member" });
    }

    // Check payer belongs to group
    if (!group.members.some(m => m.user.toString() === paidBy)) {
      return res.status(400).json({ success: false, message: "The person who paid must be a group member" });
    }

    // Check participants
    const unique = [...new Set((participants || []).map(String))];
    if (!unique.length) {
      return res.status(400).json({ success: false, message: "At least one participant is required" });
    }
    if (unique.some(id => !group.members.some(m => m.user.toString() === id))) {
      return res.status(400).json({ success: false, message: "All participants must be members of the group" });
    }

    const parsedAmount = Number(amount);
    const splits = calculateSplit({
      amount: parsedAmount,
      participants: unique,
      splitType,
      percentages,
      exactAmounts
    });

    const expense = await Expense.create({
      group: groupId,
      description: description.trim(),
      amount: parsedAmount,
      paidBy,
      participants: unique,
      splitType,
      splits,
      category: category || "other"
    });

    await expense.populate("paidBy", "name email");
    await expense.populate("participants", "name email");
    await expense.populate("splits.user", "name email");

    res.status(201).json({ success: true, expense });
  } catch (e) {
    res.status(400).json({ success: false, message: e.message });
  }
}

export async function getGroupExpenses(req, res) {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    if (!group.members.some(m => m.user.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: "Not a group member" });
    }

    const expenses = await Expense.find({ group: req.params.groupId })
      .populate("paidBy", "name email")
      .populate("participants", "name email")
      .populate("splits.user", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, count: expenses.length, expenses });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to fetch expenses" });
  }
}

export async function deleteExpense(req, res) {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: "Expense not found" });

    const group = await Group.findById(expense.group);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    // Authorization: Must be payer or group admin
    const isPayer = expense.paidBy.toString() === req.user._id.toString();
    const isAdmin = group.members.some(m => m.user.toString() === req.user._id.toString() && m.role === "admin");

    if (!isPayer && !isAdmin) {
      return res.status(403).json({ success: false, message: "Only the payer or group admin can delete this expense" });
    }

    await Expense.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Expense deleted successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Failed to delete expense" });
  }
}
