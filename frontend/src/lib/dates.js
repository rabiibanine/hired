// Date helpers. The API sends dates as "2026-12-01" and interview times as "2026-12-15T14:30:00",
// both without a time zone, so they are read as the user's own local time.

// Today in the user's time zone as YYYY-MM-DD (the en-CA locale happens to use that format).
export function todayIso() {
  return new Date().toLocaleDateString("en-CA");
}

// "2026-12-01" -> a Date at local midnight. Built from the parts so the day never shifts with the time zone.
function parseDate(isoDate) {
  const [year, month, day] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Whole days from today to the given date: 0 today, 1 tomorrow, -2 two days ago.
export function daysFromToday(isoDate) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((parseDate(isoDate) - parseDate(todayIso())) / msPerDay);
}

// "2026-12-01" -> "Dec 1, 2026"
export function formatDate(isoDate) {
  return parseDate(isoDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// "2026-12-15T14:30:00" -> "Tue, Dec 15, 2:30 PM"
export function formatDateTime(isoDateTime) {
  const [hours, minutes] = isoDateTime.slice(11, 16).split(":").map(Number);
  const date = parseDate(isoDateTime);
  date.setHours(hours, minutes);
  return date.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

// 0 -> "today", 1 -> "tomorrow", 3 -> "in 3 days"
export function relativeDays(days) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

// "2026-12-15T14:30:00" -> "2:30 PM"
export function formatTime(isoDateTime) {
  const [hours, minutes] = isoDateTime.slice(11, 16).split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes);
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

// "2026-12-15" (or a date and time) -> "Tue, Dec 15"
export function formatDay(isoDate) {
  return parseDate(isoDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

// Monday of the week that contains the given date, as YYYY-MM-DD.
export function startOfWeek(isoDate) {
  const date = parseDate(isoDate);
  const daysSinceMonday = (date.getDay() + 6) % 7; // getDay(): Sunday 0 ... Saturday 6
  date.setDate(date.getDate() - daysSinceMonday);
  return date.toLocaleDateString("en-CA");
}

// "2026-12-07" plus 7 days -> "2026-12-14"
export function addDays(isoDate, days) {
  const date = parseDate(isoDate);
  date.setDate(date.getDate() + days);
  return date.toLocaleDateString("en-CA");
}

// "2026-12-07" -> "Dec 7"
export function formatShortDate(isoDate) {
  return parseDate(isoDate).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// Server timestamps (createdAt, statusChangedAt, an event's changedAt) are UTC without a zone, like
// "2026-12-09T15:20:00". Returns the user's local calendar date for that moment, as YYYY-MM-DD.
export function utcToLocalDate(isoDateTime) {
  return new Date(`${isoDateTime}Z`).toLocaleDateString("en-CA");
}

// Whole days from one YYYY-MM-DD date to another (positive when "to" is later).
export function daysBetween(fromIso, toIso) {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((parseDate(toIso) - parseDate(fromIso)) / msPerDay);
}
