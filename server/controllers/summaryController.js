import Group from "../models/Group.js";
import Expense from "../models/Expense.js";
import Settlement from "../models/Settlement.js";

export async function getUserSummary(req, res) {
  try {
    const userId = req.user._id.toString();

    // Find all groups where current user is a member
    const groups = await Group.find({ "members.user": req.user._id }).select("_id name members");
    const groupIds = groups.map(g => g._id);

    const [expenses, settlements] = await Promise.all([
      Expense.find({ group: { $in: groupIds } }),
      Settlement.find({
        group: { $in: groupIds },
        $or: [{ from: req.user._id }, { to: req.user._id }]
      })
    ]);

    let totalPaid = 0;
    let totalShare = 0;
    const categoryTotals = {};
    const userCategoryShare = {};

    for (const e of expenses) {
      if (e.paidBy.toString() === userId) {
        totalPaid += e.amount;
      }

      const split = e.splits.find(s => s.user.toString() === userId);
      if (split) {
        totalShare += split.amount;
        userCategoryShare[e.category] = (userCategoryShare[e.category] || 0) + split.amount;
      }

      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    }

    let settlementReceived = 0;
    let settlementPaid = 0;

    for (const s of settlements) {
      if (s.to.toString() === userId) {
        settlementReceived += s.amount;
      }
      if (s.from.toString() === userId) {
        settlementPaid += s.amount;
      }
    }

    // Net balance: (what you paid out + settlements sent) - (what your share was + settlements received)
    const netBalance = (totalPaid + settlementPaid) - (totalShare + settlementReceived);

    res.json({
      success: true,
      groups: groups.length,
      expenses: expenses.length,
      totalPaid,
      totalShare,
      settlementReceived,
      settlementPaid,
      netBalance,
      categoryTotals,
      userCategoryShare
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error while loading summary" });
  }
}
