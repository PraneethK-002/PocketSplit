import Group from "../models/Group.js";
import User from "../models/User.js";
import Expense from "../models/Expense.js";
import Settlement from "../models/Settlement.js";
import calculateBalances from "../utils/calculateBalances.js";

export async function createGroup(req, res) {
  try {
    const { name, description = "" } = req.body;
    if (!name?.trim()) return res.status(400).json({ success: false, message: "Group name is required" });

    const group = await Group.create({
      name: name.trim(),
      description: description.trim(),
      createdBy: req.user._id,
      members: [{ user: req.user._id, role: "admin" }]
    });

    await group.populate("members.user", "name email");
    res.status(201).json({ success: true, group });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to create group" });
  }
}

export async function getGroups(req, res) {
  try {
    const groups = await Group.find({ "members.user": req.user._id })
      .populate("members.user", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, groups });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to fetch groups" });
  }
}

export async function getGroup(req, res) {
  try {
    const group = await Group.findById(req.params.id).populate("members.user", "name email");
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    if (!group.members.some(m => m.user._id.toString() === req.user._id.toString())) {
      return res.status(403).json({ success: false, message: "Not a group member" });
    }

    res.json({ success: true, group });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to fetch group details" });
  }
}

export async function addMember(req, res) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    const admin = group.members.find(m => m.user.toString() === req.user._id.toString() && m.role === "admin");
    if (!admin) return res.status(403).json({ success: false, message: "Only an admin can add members" });

    const user = await User.findOne({ email: req.body.email?.toLowerCase().trim() });
    if (!user) return res.status(404).json({ success: false, message: "User not found. Ask them to register first." });

    if (group.members.some(m => m.user.toString() === user._id.toString())) {
      return res.status(400).json({ success: false, message: "User is already a member of this group" });
    }

    group.members.push({ user: user._id, role: "member" });
    await group.save();
    await group.populate("members.user", "name email");

    res.json({ success: true, group });
  } catch (e) {
    res.status(500).json({ success: false, message: "Failed to add member" });
  }
}

export async function removeMember(req, res) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    const admin = group.members.find(m => m.user.toString() === req.user._id.toString() && m.role === "admin");
    if (!admin) return res.status(403).json({ success: false, message: "Only an admin can remove members" });

    if (req.params.userId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: "Admin cannot remove themselves" });
    }

    const memberExists = group.members.some(m => m.user.toString() === req.params.userId);
    if (!memberExists) {
      return res.status(404).json({ success: false, message: "Member not found in this group" });
    }

    // Mathematical integrity check: verify user balance is 0 before removing
    const [expenses, settlements] = await Promise.all([
      Expense.find({ group: req.params.id }),
      Settlement.find({ group: req.params.id })
    ]);

    const balances = calculateBalances(expenses);
    for (const s of settlements) {
      const from = s.from.toString(), to = s.to.toString();
      balances.set(from, (balances.get(from) || 0) + s.amount);
      balances.set(to, (balances.get(to) || 0) - s.amount);
    }

    const userBalance = balances.get(req.params.userId) || 0;
    if (userBalance !== 0) {
      const formatted = (Math.abs(userBalance) / 100).toFixed(2);
      const direction = userBalance > 0 ? "is owed" : "owes";
      return res.status(400).json({
        success: false,
        message: `Cannot remove member because they currently ${direction} ₹${formatted}. Please settle their balance first.`
      });
    }

    group.members = group.members.filter(m => m.user.toString() !== req.params.userId);
    await group.save();

    res.json({ success: true, message: "Member removed successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error while removing member" });
  }
}

export async function deleteGroup(req, res) {
  try {
    const group = await Group.findById(req.params.id);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    const admin = group.members.find(
      (m) => m.user.toString() === req.user._id.toString() && m.role === "admin"
    );
    if (!admin) {
      return res.status(403).json({ success: false, message: "Only an admin can delete this group" });
    }

    await Promise.all([
      Expense.deleteMany({ group: group._id }),
      Settlement.deleteMany({ group: group._id })
    ]);
    await group.deleteOne();

    res.json({ success: true, message: "Group deleted successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Failed to delete group" });
  }
}
