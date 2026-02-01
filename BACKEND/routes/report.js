const express = require("express");
const router = express.Router();
const { validateRequest } = require("../middleware/validation");

const Report = require("../models/Report");
const User = require("../models/User");

router.post("/", validateRequest, async (req, res) => {
  const { reporterId, reportedId, reason } = req.body;

  if (!reporterId || !reportedId || !reason) {
    return res.status(400).json({ msg: "Missing required fields" });
  }

  if (reporterId === reportedId) {
    return res.status(400).json({ msg: "Cannot report yourself" });
  }

  const recentReport = await Report.findOne({
    reporter: reporterId,
    reported: reportedId,
    createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
  });

  if (recentReport) {
    return res
      .status(400)
      .json({ msg: "You already reported this user today" });
  }

  try {
    const report = new Report({
      reporter: reporterId,
      reported: reportedId,
      reason,
    });

    await report.save();

    const reportedUser = await User.findById(reportedId);
    if (reportedUser) {
      reportedUser.reportCount = (reportedUser.reportCount || 0) + 1;

      if (reportedUser.reportCount >= 3) {
        reportedUser.isBanned = true;
        reportedUser.banReason = "Automatic ban due to multiple reports";
      }

      await reportedUser.save();
    }

    res.json({ success: true, msg: "Report submitted successfully" });
  } catch (err) {
    console.error("Report error:", err.message);
    res.status(500).json({ msg: "Error submitting report" });
  }
});

module.exports = router;
