/* Dates are stored as local "YYYY-MM-DD" strings. toISOString() is never used for them:
   it returns the UTC day, which in India is still yesterday until 5:30 AM. */

const DAY_MS = 24 * 60 * 60 * 1000;

const DATE_FORMATS = {
    full: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    short: new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }),
    month: new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }),
    monthShort: new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit" }),
    weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" })
};

function pad2(number) {
    return String(number).padStart(2, "0");
}

function toDateString(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function toTimeString(date) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function parseDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
}

/** Accepts only real calendar dates, so "2026-02-31" is rejected. */
function isValidDateString(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && toDateString(parseDate(value)) === value;
}

function todayString() {
    return toDateString(new Date());
}

function addDays(dateString, days) {
    const date = parseDate(dateString);
    date.setDate(date.getDate() + days);
    return toDateString(date);
}

function daysBetween(from, to) {
    return Math.round((parseDate(to) - parseDate(from)) / DAY_MS);
}

/** Monday of the current week. */
function startOfWeek() {
    const today = new Date();
    return addDays(toDateString(today), -((today.getDay() + 6) % 7));
}

function startOfMonth() {
    return `${todayString().slice(0, 7)}-01`;
}

function formatDate(dateString, style = "full") {
    return DATE_FORMATS[style].format(parseDate(dateString));
}

function formatDateGroup(dateString) {
    const today = todayString();
    if (dateString === today) return "Today";
    if (dateString === addDays(today, -1)) return "Yesterday";
    return formatDate(dateString);
}
