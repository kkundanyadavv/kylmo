const express = require("express");
const router = express.Router();
const User = require("../models/User");
const Report = require("../models/Report");
const ActivityLog = require("../models/ActivityLog");

router.get("/reports", async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("reporter", "nickname gender")
      .populate("reported", "nickname gender isBanned")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(reports);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post("/ban-user", async (req, res) => {
  try {
    const { userId, reason } = req.body;

    if (!userId || !reason) {
      return res.status(400).json({ msg: "userId and reason required" });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        isBanned: true,
        banReason: reason,
        isActive: false,
      },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    res.json({ success: true, msg: "User banned successfully", user });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post("/unban-user", async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ msg: "userId required" });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        isBanned: false,
        banReason: null,
        isActive: true,
      },
      { new: true },
    );

    if (!user) {
      return res.status(404).json({ msg: "User not found" });
    }

    res.json({ success: true, msg: "User unbanned successfully", user });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const bannedUsers = await User.countDocuments({ isBanned: true });
    const activeUsers = await User.countDocuments({
      lastLogin: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
    });
    const totalReports = await Report.countDocuments();
    const unresolvedReports = await Report.countDocuments({ resolved: false });

    res.json({
      totalUsers,
      bannedUsers,
      activeUsers,
      totalReports,
      unresolvedReports,
      timestamp: new Date(),
    });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.get("/logs", async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(500);

    res.json(logs);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

router.post("/resolve-report", async (req, res) => {
  try {
    const { reportId, action } = req.body;

    if (!reportId) {
      return res.status(400).json({ msg: "reportId required" });
    }

    const report = await Report.findByIdAndUpdate(
      reportId,
      { resolved: true, action },
      { new: true },
    );

    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
});

module.exports = router;
