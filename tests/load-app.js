/* Runs the real app scripts, in the order index.html loads them, inside a sandbox without a DOM. */
import fs from "node:fs";
import vm from "node:vm";

const root = new URL("../", import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), "utf8");
const scripts = [...read("index.html").matchAll(/<script defer src="(js\/(?:core|data|services)\/[^"]+)"/g)].map(match => match[1]);

export function loadApp() {
    const storage = new Map();
    const database = new Map();
    const sandbox = {
        console, crypto, setTimeout, clearTimeout,
        window: {},
        document: { addEventListener() {} },
        localStorage: {
            getItem: key => storage.get(key) ?? null,
            setItem: (key, value) => storage.set(key, String(value))
        }
    };
    vm.createContext(sandbox);
    vm.runInContext(scripts.map(read).join("\n")
        + "\n;var Router = { refresh() {} }; var showToast = () => {};"
        + "\nvar app = { AppState, BANKS, Trips, Transfers, CategoryMemory, flowOf, getTotals, Backup, Categories, MessageParser, Deduplicator, Tracking, Transactions, Analytics, Native,"
        + " formatCurrency, formatCompact, formatDateGroup, todayString, toDateString, addDays, categorize, getBankIcon, findBankBySender,"
        + " normalizeTransaction, getCategoryIcon, generateSampleTransactions, Database };", sandbox);
    const { app } = sandbox;
    Object.assign(app.Database, {
        async getAll(store) { return [...(database.get(store) || new Map()).values()]; },
        async put(store, items) {
            if (!database.has(store)) database.set(store, new Map());
            items.forEach(item => database.get(store).set(item.id, JSON.parse(JSON.stringify(item))));
        },
        async remove(store, ids) { ids.forEach(id => database.get(store)?.delete(id)); },
        async clear(store) { database.get(store)?.clear(); },
        async setSetting(id, value) { return this.put("settings", [{ id, value }]); }
    });
    return app;
}
