/* Reading and changing transactions. Every change goes through here: database, memory, then screen. */

const SOURCE_LABELS = { sms: "Bank SMS", notification: "App notification", dummy: "Sample data", manual: "Manual entry" };

function sortTransactions(list) {
    const key = item => `${item.date} ${item.time || "00:00"}`;
    return list
        .map(item => [key(item), item])
        .sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0))
        .map(([, item]) => item);
}

/** Returns a clean transaction, or null when the essentials are missing. Used for stored and imported data. */
function normalizeTransaction(raw) {
    const amount = Number(raw?.amount);
    if (!raw?.id || !(amount > 0) || !["income", "expense"].includes(raw.type) || !isValidDateString(raw.date)) return null;

    const text = (value, fallback = "") => (value == null ? fallback : String(value));
    const category = text(raw.category) || DEFAULT_CATEGORY_FOR[raw.type];
    const transaction = {
        id: String(raw.id),
        type: raw.type,
        amount,
        merchant: text(raw.merchant) || category,
        category,
        date: raw.date,
        time: /^\d{2}:\d{2}$/.test(raw.time) ? raw.time : "",
        account: text(raw.account),
        note: text(raw.note),
        source: Object.hasOwn(SOURCE_LABELS, raw.source) ? raw.source : "manual",
        createdAt: Number.isNaN(Date.parse(raw.createdAt)) ? parseDate(raw.date).toISOString() : raw.createdAt,
        updatedAt: text(raw.updatedAt) || new Date().toISOString()
    };
    if (raw.refNo) transaction.refNo = String(raw.refNo);
    if (typeof raw.transfer === "boolean") transaction.transfer = raw.transfer;
    if (raw.transfer && raw.transferPair) transaction.transferPair = String(raw.transferPair);
    if (raw.trip) transaction.trip = String(raw.trip);
    if (raw.smsId) transaction.smsId = String(raw.smsId);
    if (Array.isArray(raw.messages)) {
        transaction.messages = raw.messages
            .filter(message => message && message.hash)
            .map(({ source, hash, at }) => ({ source: String(source), hash: String(hash), at: Number(at) || 0 }));
    }
    return transaction;
}

const Transactions = {
    async load() {
        const stored = await Database.getAll("transactions");
        // Older versions kept the full notification text. The app promises not to, so drop it.
        const withRawText = stored.filter(item => "rawNotification" in item);
        if (withRawText.length) {
            await Database.put("transactions", withRawText.map(({ rawNotification, title, packageName, ...rest }) => rest));
        }
        AppState.transactions = sortTransactions(stored.map(normalizeTransaction).filter(Boolean));
    },

    /** Finds transfers between the user's own accounts among what is already stored. */
    async linkTransfers() {
        await this.save(Transfers.link(AppState.transactions));
    },

    find(id) {
        return AppState.transactions.find(item => item.id === id);
    },

    /** Adds or replaces any number of transactions with one write and one redraw. */
    async save(items) {
        if (!items.length) return;
        const now = new Date().toISOString();
        const saved = items.map(item => normalizeTransaction({ ...item, updatedAt: now })).filter(Boolean);
        await Database.put("transactions", saved);
        const byId = new Map(AppState.transactions.map(item => [item.id, item]));
        for (const item of saved) byId.set(item.id, item);
        AppState.transactions = sortTransactions([...byId.values()]);
        Router.refresh();
    },

    async remove(transactions) {
        await this.discard(transactions);
        await this.dismissMessages(transactions);
        Router.refresh();
    },

    /** Drops transactions without remembering their messages as unwanted. */
    async discard(transactions) {
        const ids = new Set(transactions.map(item => item.id));
        await Database.remove("transactions", [...ids]);
        AppState.transactions = AppState.transactions.filter(item => !ids.has(item.id));
    },

    async clear() {
        await Database.clear("transactions");
        await Database.setSetting("dismissedMessages", []);
        AppState.dismissedMessages = [];
        AppState.transactions = [];
        Tracking.ignoreUntilNow(); // only a manual inbox sync may bring old messages back
        Router.refresh();
    },

    /** Remembers which messages the user threw away so the next inbox sync does not re-import them. */
    async dismissMessages(transactions) {
        const entries = transactions.flatMap(item => [
            ...(item.messages || []),
            ...(item.smsId ? [{ legacyId: item.smsId }] : [])
        ]);
        if (!entries.length) return;
        AppState.dismissedMessages = [...AppState.dismissedMessages, ...entries].slice(-5000);
        await Database.setSetting("dismissedMessages", AppState.dismissedMessages);
    },

    async removeSamples() {
        const samples = AppState.transactions.filter(item => item.source === "dummy");
        if (samples.length) await this.remove(samples);
    }
};

/** What a transaction means for the totals: "income", "expense", "transfer" or "investment".
    Money taken back out of an investment is not earned again, so it is an "investment" too; dividends are income. */
function flowOf(transaction) {
    if (transaction.transfer) return "transfer";
    if (transaction.category !== INVESTMENT_CATEGORY) return transaction.type;
    return transaction.type === "income" && INVESTMENT_EARNINGS.test(transaction.merchant) ? "income" : "investment";
}

/** Whether the transaction changes what was earned or spent. */
function isEarnedOrSpent(transaction) {
    return ["income", "expense"].includes(flowOf(transaction));
}

/** @returns invested: money put in less money taken out; balance: what is left to use */
function getTotals(transactions) {
    let income = 0;
    let expenses = 0;
    let invested = 0;
    for (const item of transactions) {
        const flow = flowOf(item);
        if (flow === "income") income += item.amount;
        else if (flow === "expense") expenses += item.amount;
        else if (flow === "investment") invested += item.type === "expense" ? item.amount : -item.amount;
    }
    return { income, expenses, invested, savings: income - expenses, balance: income - expenses - invested };
}

/** Sums expenses by any key and returns [key, {total, count}] pairs, largest first. */
function groupExpenses(transactions, keyOf) {
    const groups = new Map();
    for (const item of transactions) {
        if (flowOf(item) !== "expense") continue;
        const key = keyOf(item);
        const group = groups.get(key) || { total: 0, count: 0 };
        group.total += item.amount;
        group.count += 1;
        groups.set(key, group);
    }
    return [...groups].sort(([, a], [, b]) => b.total - a.total);
}

function transactionsBetween(from, to) {
    return AppState.transactions.filter(item => item.date >= from && item.date <= to);
}

function getMonthTransactions() {
    const month = todayString().slice(0, 7);
    return AppState.transactions.filter(item => item.date.startsWith(month));
}

function getFilteredTransactions() {
    const { type, period, query } = AppState.filters;
    const month = todayString().slice(0, 7);
    const weekStart = startOfWeek();
    const needle = query.toLowerCase();

    return AppState.transactions.filter(item =>
        (type === "all" || flowOf(item) === type)
        && (period !== "month" || item.date.startsWith(month))
        && (period !== "week" || (item.date >= weekStart && item.date <= addDays(weekStart, 6)))
        && (!needle || `${item.merchant} ${item.category} ${item.account} ${item.note} ${item.amount}`.toLowerCase().includes(needle)));
}
