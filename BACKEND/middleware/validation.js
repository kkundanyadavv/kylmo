const sanitizeHtml = require("sanitize-html");

const validateInput = {
  nickname: (nickname) => {
    if (!nickname || typeof nickname !== "string") return false;
    if (nickname.length < 2 || nickname.length > 20) return false;
    return /^[a-zA-Z0-9_\- ]+$/.test(nickname);
  },

  bio: (bio) => {
    if (!bio || typeof bio !== "string") return false;
    if (bio.length < 5 || bio.length > 100) return false;
    return true;
  },

  sanitize: (text) => {
    return sanitizeHtml(text, {
      allowedTags: [],
      allowedAttributes: {},
    });
  },
};

const validateRequest = (req, res, next) => {
  if (req.body.nickname) {
    if (!validateInput.nickname(req.body.nickname)) {
      return res.status(400).json({
        msg: "Invalid nickname. Use 2-20 characters (alphanumeric, spaces, - and _)",
      });
    }
    req.body.nickname = req.body.nickname.trim();
  }

  if (req.body.bio) {
    if (!validateInput.bio(req.body.bio)) {
      return res.status(400).json({
        msg: "Bio must be 5-100 characters",
      });
    }
    req.body.bio = validateInput.sanitize(req.body.bio.trim());
  }

  if (req.body.reason) {
    req.body.reason = validateInput.sanitize(req.body.reason);
  }

  next();
};

module.exports = { validateInput, validateRequest };
