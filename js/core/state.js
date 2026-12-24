/* In-memory application state. IndexedDB is the source of truth between launches. */

const AppState = {
    transactions: [], // always sorted, newest first
    categories: [],
    dismissedMessages: [], // messages whose transaction was deleted, so a sync does not bring them back
    learnedCategories: new Map(), // "expense|merchant name" -> category the user chose
    trips: [], // newest first
    settings: {
        currency: DEFAULT_CURRENCY,
        budget: 35000,
        appearance: "light"
    },
    currentPage: "home",
    filters: { type: "all", period: "all", query: "" },
    analytics: { timeframe: "month", chartMode: "bar" }
};
