exports.resetIfNeeded = user => {

  const now = new Date();
  const last = new Date(user.lastReset);

  if (
    now.toDateString() !== last.toDateString()
  ) {
    user.dailyUsage.male = 0;
    user.dailyUsage.female = 0;
    user.lastReset = now;
  }
};
