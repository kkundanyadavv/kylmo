const bcrypt = require("bcrypt");

exports.hashDevice = async (fp) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(fp, salt);
};

exports.compareDevice = async (fp, hash) => {
  return bcrypt.compare(fp, hash);
};
