const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    deviceHash: {
      type: String,
      unique: true,
    },

    nickname: {
      type: String,
      maxLength: 20,
    },

    bio: {
      type: String,
      maxLength: 100,
    },

    gender: {
      type: String,
      enum: ["Male", "Female"],
    },

    dailyUsage: {
      male: { type: Number, default: 0 },
      female: { type: Number, default: 0 },
    },

    lastReset: {
      type: Date,
      default: Date.now,
    },

    lastMatched: {
      type: Date,
      default: null,
    },

    lastLogin: {
      type: Date,
      default: Date.now,
    },

    lastIP: String,

    reportCount: {
      type: Number,
      default: 0,
    },

    isBanned: {
      type: Boolean,
      default: false,
    },

    banReason: String,

    blockedUsers: [mongoose.Schema.Types.ObjectId],

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true, versionKey: false },
);

UserSchema.index({ lastLogin: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model("User", UserSchema);
