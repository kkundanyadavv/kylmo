const mongoose = require("mongoose");

const ActivityLogSchema = new mongoose.Schema({
  action: String,
  userId: mongoose.Schema.Types.ObjectId,
  ip: String,
  userAgent: String,
  status: Number,
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 2592000,
  },
});

module.exports = mongoose.model("ActivityLog", ActivityLogSchema);
