const mongoose = require("mongoose");

const ReportSchema = new mongoose.Schema({
  reporter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  reported: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },

  reason: String,

  resolved: {
    type: Boolean,
    default: false,
  },

  action: {
    type: String,
    enum: ["none", "warning", "ban"],
    default: "none",
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Report", ReportSchema);
