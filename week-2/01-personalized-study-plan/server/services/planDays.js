const DAY = 24 * 60 * 60 * 1000;
export const MAX_PLAN_DAYS = 30;

function startOfUtcDay(value) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

export function inclusiveDays(deadline, now = new Date()) {
  return Math.round((startOfUtcDay(deadline) - startOfUtcDay(now)) / DAY) + 1;
}

export function checkWindow(days) {
  if (days <= 0) return "Study goal deadline has already passed";
  if (days > MAX_PLAN_DAYS) return `AI plans currently support up to ${MAX_PLAN_DAYS} days`;
  return null;
}
