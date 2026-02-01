const ActivityLog = require("../models/ActivityLog");

const logActivity = async (req, res, next) => {
  if (req.path === "/" || req.path === "/health") {
    return next();
  }

  setImmediate(async () => {
    try {
      await ActivityLog.create({
        action: `${req.method} ${req.path}`,
        userId: req.body.userId || null,
        ip: req.ip,
        userAgent: req.get("user-agent"),
        status: res.statusCode,
      });
    } catch (err) {
      console.error("Logging error:", err.message);
    }
  });

  next();
};

module.exports = { logActivity };
