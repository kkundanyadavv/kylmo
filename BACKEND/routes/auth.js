const axios = require("axios");
const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { hashDevice } = require("../middleware/hash");
const { validateRequest } = require("../middleware/validation");

router.post("/register", validateRequest, async (req, res) => {
  try {
    const { fingerprint, nickname, bio, image } = req.body;

    if (!image) return res.status(400).json({ msg: "Image required" });
    if (!nickname || !bio)
      return res.status(400).json({ msg: "Nickname and bio required" });

    console.log("Sending image to AI service...");
    let aiRes;

    try {
      aiRes = await axios.post(
        "http://127.0.0.1:8000/verify",
        { image },
        {
          timeout: 30000,
        },
      );
    } catch (aiError) {
      console.error(
        "AI Service Error:",
        aiError.response?.data || aiError.message,
      );
      return res.status(400).json({
        msg:
          aiError.response?.data?.detail ||
          "Could not verify face. Please ensure your face is clearly visible and try again.",
      });
    }

    const gender = aiRes.data.gender;
    console.log("AI Response - Gender:", gender);

    if (!gender || gender === "Unknown") {
      return res.status(400).json({
        msg: "Face not clear. Please try again with better lighting.",
      });
    }

    let normalizedGender = gender;
    if (gender === "Man") normalizedGender = "Male";
    else if (gender === "Woman") normalizedGender = "Female";
    else {
      console.warn("Unexpected gender value:", gender);
      return res
        .status(400)
        .json({ msg: "Could not determine gender. Please try again." });
    }

    const hashed = await hashDevice(fingerprint);

    const user = new User({
      deviceHash: hashed,
      nickname,
      bio,
      gender: normalizedGender,
    });

    await user.save();
    console.log("User saved successfully with gender:", normalizedGender);

    res.json({ success: true });
  } catch (err) {
    console.error("Registration error:", {
      status: err.response?.status,
      statusText: err.response?.statusText,
      data: err.response?.data,
      message: err.message,
    });
    const errorMsg =
      err.response?.data?.detail || err.message || "Verification failed";
    res.status(500).json({ msg: errorMsg });
  }
});

router.post("/login", async (req, res) => {
  const { fingerprint } = req.body;

  if (!fingerprint) {
    return res.status(400).json({ msg: "Fingerprint required" });
  }

  try {
    const users = await User.find();

    for (let u of users) {
      const ok = await require("../middleware/hash").compareDevice(
        fingerprint,
        u.deviceHash,
      );

      if (ok) {
        if (u.isBanned) {
          return res.status(403).json({
            msg: "Your account has been banned due to violation of community guidelines",
          });
        }

        u.lastLogin = Date.now();
        u.lastIP = req.ip;
        await u.save();

        return res.json(u);
      }
    }

    res.json(null);
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ msg: "An error occurred during login" });
  }
});

module.exports = router;
