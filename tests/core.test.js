import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./load-app.js";

const app = loadApp();
const expense = (id, date, amount = 100) => ({ id, type: "expense", amount, merchant: "Shop", category: "Food", date, time: "10:00" });

test("currency", () => {
    assert.equal(app.formatCurrency(-500), "−₹500");
    assert.equal(app.formatCurrency(99.5), "₹99.50");
    assert.equal(app.formatCurrency(1234567), "₹12,34,567");
    assert.equal(app.formatCompact(2500), "₹2.5k");
    assert.equal(app.formatCompact(120000), "₹1.2L");
});

test("categories match whole words only", () => {
    assert.equal(app.categorize("expense", "Rahul Sharma", "for other services visit SBI"), "Other");
    assert.equal(app.categorize("income", "Ravi", "Current balance INR 9000"), "Other Income");
    assert.equal(app.categorize("expense", "Vi Postpaid"), "Bills");
    assert.equal(app.categorize("expense", "Adani Electricity"), "Bills");
});

test("invalid or hostile stored data is rejected or neutralised", () => {
    assert.equal(app.normalizeTransaction({ id: 1, type: "expense", amount: 5 }), null);
    assert.equal(app.normalizeTransaction({ id: 1, type: "expense", amount: 5, date: "2026-02-31" }), null);
    assert.equal(app.normalizeTransaction({ ...expense("x", "2026-01-01"), time: "<img src=x>" }).time, "");
    assert.ok(!app.getCategoryIcon("<img onerror=1>").includes("img"));
});

test("notes mentioning reminders are kept, and raw notification text from old versions is dropped", async () => {
    const fresh = loadApp();
    await fresh.Database.put("transactions", [
        { ...expense("mine", "2026-12-01"), note: "reminder: upcoming trip" },
        { ...expense("old", "2026-12-02"), source: "notification", rawNotification: "Paid ₹100 to Shop" }
    ]);
    await fresh.Transactions.load();
    assert.equal(fresh.AppState.transactions.length, 2);
    assert.ok((await fresh.Database.getAll("transactions")).every(item => !("rawNotification" in item)));
});

test("duplicate default categories are merged", async () => {
    const fresh = loadApp();
    await fresh.Database.put("categories", [
        { id: "investments", name: "Investments" }, { id: "expense-investments", name: "Investments" }, { id: "c1", name: "Pets", custom: true }
    ]);
    await fresh.Categories.load();
    const names = fresh.AppState.categories.map(item => item.name);
    assert.equal(new Set(names).size, names.length);
    assert.ok(names.includes("Pets") && names.includes("Cash"));
});

test("backup round trip", async () => {
    const fresh = loadApp();
    const parsed = fresh.Backup.parse(JSON.stringify({ transactions: [expense("a", "2026-12-01"), { id: "bad" }] }));
    assert.equal(parsed.transactions.length, 1);
    assert.equal(parsed.skipped, 1);
    assert.throws(() => fresh.Backup.parse("{}"));
});

test("analytics periods match their labels", () => {
    const today = app.todayString();
    app.AppState.transactions = Array.from({ length: 200 }, (_, i) => expense(`t${i}`, app.addDays(today, -i)));
    for (const [timeframe, days] of [["week", 7], ["30days", 30], ["all", 200]]) {
        const summary = app.Analytics.summarize(timeframe);
        const { points } = app.Analytics.timeline(summary);
        assert.equal(summary.days, days);
        assert.equal(summary.expenses, days * 100);
        assert.equal(points.reduce((sum, point) => sum + point.value, 0), days * 100, "chart and total agree");
    }
});

test("chart data adds up and categories keep their colour", () => {
    const today = app.todayString();
    const names = ["Food", "Bills", "Travel", "Health", "Shopping", "Transport", "Education", "Other"];
    app.AppState.transactions = names.flatMap((category, i) => [0, 3, 8].map(day => ({ ...expense(`${category}${day}`, app.addDays(today, -day), 800 - i * 100), category })))
        .sort((a, b) => (a.date < b.date ? 1 : -1));
    const slots = timeframe => new Map(Array.from(app.Analytics.foldCategories(app.Analytics.summarize(timeframe).transactions), group => [group.name, group.slot]));
    for (const [name, slot] of slots("week")) assert.equal(slots("all").get(name), slot);

    const summary = app.Analytics.summarize("week");
    const groups = app.Analytics.foldCategories(summary.transactions);
    assert.equal(groups.reduce((sum, group) => sum + group.total, 0), summary.expenses);
    for (const point of app.Analytics.timeline(summary).points) {
        assert.equal(groups.reduce((sum, group) => sum + point.part(group.name), 0), point.value);
    }
    assert.equal(app.Analytics.previousRunningTotal(summary).at(-1), 3600);
    assert.equal(app.Analytics.calendar().length, 35);
    assert.equal(app.Analytics.calendar().find(day => day.date === today).total, 3600);
    assert.equal(app.Analytics.months().length, 6);
});

test("dates are local, also just after midnight in India", () => {
    mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T02:00:00+05:30") });
    try {
        // The sandbox has its own Date, so check through values passed in from here.
        assert.equal(app.toDateString(new Date()), "2026-12-24");
        const parsed = app.MessageParser.parseNotification({ packageName: "com.phonepe.app", title: "PhonePe", text: "Paid ₹5 to Foo", date: Date.now() });
        assert.equal(parsed.date, "2026-12-24");
    } finally {
        mock.timers.reset();
    }
    assert.equal(app.formatDateGroup(app.todayString()), "Today");
    assert.equal(app.formatDateGroup(app.addDays(app.todayString(), -1)), "Yesterday");
});

test("investments are neither spending nor income, and money taken out lowers them", () => {
    const app = loadApp();
    const item = (type, amount, category, merchant = "Zerodha") => ({ type, amount, category, merchant });
    const totals = app.getTotals([
        item("income", 50000, "Salary"), item("expense", 10000, "Food"), item("expense", 8000, "Investments"),
        item("income", 3000, "Investments"), item("income", 200, "Investments", "Dividend")
    ]);
    assert.deepEqual({ ...totals }, { income: 50200, expenses: 10000, invested: 5000, savings: 40200, balance: 35200 });
});
