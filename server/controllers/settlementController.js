import Group from "../models/Group.js";
import Settlement from "../models/Settlement.js";

const isMember = (group, userId) =>
  group.members.some(m => m.user.toString() === userId.toString());

export async function createSettlement(req, res) {
  try {
    const { groupId } = req.params;
    const { from, to, amount, note = "" } = req.body;

    const parsedAmount = Number(amount);
    if (!from || !to || from === to || !Number.isInteger(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ success: false, message: "Invalid settlement details. Amount must be a positive integer in paise." });
    }

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    if (!isMember(group, req.user._id)) {
      return res.status(403).json({ success: false, message: "Not a group member" });
    }

    if (!isMember(group, from) || !isMember(group, to)) {
      return res.status(400).json({ success: false, message: "Both settlement participants must be group members" });
    }

    const settlement = await Settlement.create({
      group: groupId,
      from,
      to,
      amount: parsedAmount,
      note: note.trim()
    });

    await settlement.populate("from", "name email");
    await settlement.populate("to", "name email");

    res.status(201).json({ success: true, settlement });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error while creating settlement" });
  }
}

export async function getGroupSettlements(req, res) {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    if (!isMember(group, req.user._id)) {
      return res.status(403).json({ success: false, message: "Not a group member" });
    }

    const settlements = await Settlement.find({ group: req.params.groupId })
      .populate("from", "name email")
      .populate("to", "name email")
      .sort({ createdAt: -1 });

    res.json({ success: true, settlements });
  } catch (e) {
    res.status(500).json({ success: false, message: "Server error while fetching settlements" });
  }
}

export async function deleteSettlement(req, res) {
  try {
    const settlement = await Settlement.findById(req.params.id);
    if (!settlement) return res.status(404).json({ success: false, message: "Settlement not found" });

    const group = await Group.findById(settlement.group);
    if (!group) return res.status(404).json({ success: false, message: "Group not found" });

    const isSender = settlement.from.toString() === req.user._id.toString();
    const isReceiver = settlement.to.toString() === req.user._id.toString();
    const isAdmin = group.members.some(m => m.user.toString() === req.user._id.toString() && m.role === "admin");

    if (!isSender && !isReceiver && !isAdmin) {
      return res.status(403).json({ success: false, message: "Only the sender, recipient, or group admin can delete this settlement" });
    }

    await Settlement.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Settlement removed successfully" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ success: false, message: "Server error while deleting settlement" });
  }
}
