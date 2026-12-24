/* Numbers, text and small general helpers. */

const CURRENCIES = {
    "₹": { code: "INR", name: "Indian Rupee", locale: "en-IN" },
    "$": { code: "USD", name: "US Dollar", locale: "en-US" },
    "€": { code: "EUR", name: "Euro", locale: "en-IE" },
    "£": { code: "GBP", name: "British Pound", locale: "en-GB" },
    "¥": { code: "JPY", name: "Japanese Yen", locale: "ja-JP" }
};
const DEFAULT_CURRENCY = "₹";

// Building an Intl formatter is expensive, so each one is created once and reused.
const numberFormatters = new Map();

function numberFormatter(locale, decimals) {
    const key = `${locale}:${decimals}`;
    if (!numberFormatters.has(key)) {
        numberFormatters.set(key, new Intl.NumberFormat(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        }));
    }
    return numberFormatters.get(key);
}

function formatCurrency(amount) {
    const symbol = AppState.settings.currency;
    const cents = Math.round((Number(amount) || 0) * 100);
    const value = Math.abs(cents) / 100;
    const text = numberFormatter(CURRENCIES[symbol].locale, cents % 100 ? 2 : 0).format(value);
    return `${cents < 0 ? "−" : ""}${symbol}${text}`;
}

function formatSigned(amount) {
    return `${amount > 0 ? "+" : ""}${formatCurrency(amount)}`;
}

/** Short form for chart axes: ₹2.5k, ₹1.2L, $3M. */
function formatCompact(value) {
    const symbol = AppState.settings.currency;
    const units = symbol === "₹"
        ? [[1e7, "Cr"], [1e5, "L"], [1e3, "k"]]
        : [[1e9, "B"], [1e6, "M"], [1e3, "k"]];
    const [size, suffix] = units.find(([size]) => Math.abs(value) >= size) || [1, ""];
    return `${symbol}${Number((value / size).toFixed(1))}${suffix}`;
}

function percentOf(part, whole) {
    return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

function plural(count, word) {
    return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function escapeHTML(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function generateId(prefix = "tx") {
    return `${prefix}-${crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)}`;
}

function debounce(callback, delay) {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => callback(...args), delay);
    };
}

/** Small stable hash (cyrb53) used to recognise a message again without storing its text. */
function hashText(text) {
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i);
        h1 = Math.imul(h1 ^ code, 2654435761);
        h2 = Math.imul(h2 ^ code, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Blends two #rrggbb colours; amount 0 gives the first, 1 the second. */
function mixColours(from, to, amount) {
    const channel = (hex, index) => parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
    return `#${[0, 1, 2].map(index => Math.round(channel(from, index) + (channel(to, index) - channel(from, index)) * amount).toString(16).padStart(2, "0")).join("")}`;
}
