import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./load-app.js";

const expense = (id, date, amount, category = "Food", extra = {}) => ({ id, date, amount, category, type: "expense", merchant: id, account: "SBI", time: "13:00", ...extra });
const GOA = { id: "goa", name: "Goa", from: "2026-01-10", to: "2026-01-14", budget: 10000 };

async function withTrip(items, trip = GOA) {
    const app = loadApp();
    await app.Transactions.save(items);
    await app.Trips.save(trip);
    const names = id => Array.from(app.Trips.summarize(app.Trips.find(id || trip.id)).transactions, item => item.id).sort().join();
    return { app, names };
}

test("spending on trip days is added by itself; bills, investments, income and transfers are not", async () => {
    const { names } = await withTrip([
        expense("first", "2026-01-10", 100), expense("last", "2026-01-14", 100), expense("cash", "2026-01-12", 100, "Cash"),
        expense("early", "2026-01-09", 100), expense("late", "2026-01-15", 100),
        expense("rent", "2026-01-12", 100, "Bills"), expense("sip", "2026-01-12", 100, "Investments"),
        expense("own", "2026-01-12", 100, "Other", { transfer: true }), expense("pay", "2026-01-12", 100, "Salary", { type: "income" })
    ]);
    assert.equal(names(), "cash,first,last");
});

test("the user's choice wins, and survives a change of dates", async () => {
    const { app, names } = await withTrip([
        expense("flight", "2025-12-20", 4000, "Travel", { trip: "goa" }), expense("lunch", "2026-01-11", 500),
        expense("gift", "2026-01-11", 900, "Shopping", { trip: "none" }), expense("dinner", "2026-01-13", 600)
    ]);
    assert.equal(names(), "dinner,flight,lunch");
    await app.Trips.save({ ...GOA, to: "2026-01-12" });
    assert.equal(names(), "flight,lunch");
    await app.Trips.remove("goa");
    assert.equal(app.AppState.transactions.length, 4);
    assert.equal(app.Trips.tripOf(app.Transactions.find("flight")), undefined);
});

test("totals subtract refunds and keep bookings out of the daily average", async () => {
    const { app } = await withTrip([
        expense("flight", "2025-12-20", 4000, "Travel", { trip: "goa" }), expense("lunch", "2026-01-11", 500),
        expense("refund", "2026-01-20", 1000, "Refund & Cashback", { type: "income", trip: "goa" })
    ]);
    const { total, before, perDay, left, days } = app.Trips.summarize(app.Trips.find("goa"));
    assert.deepEqual([total, before, perDay, left, days], [3500, 4000, 100, 6500, 5]);
});

test("trips may not overlap", async () => {
    const { app } = await withTrip([]);
    const clash = (from, to) => app.Trips.overlapping({ id: "x", from, to })?.id;
    assert.equal(clash("2026-01-14", "2026-01-20"), "goa");
    assert.equal(clash("2026-01-01", ""), "goa");
    assert.equal(clash("2026-01-15", ""), undefined);
    assert.equal(app.Trips.overlapping({ ...GOA, to: "2026-01-20" }), undefined);
});

test("status follows the dates and ending a trip keeps today's spending", async () => {
    const app = loadApp();
    const today = app.todayString();
    await app.Trips.save({ id: "now", name: "Now", from: app.addDays(today, -2), to: "" });
    assert.equal(app.Trips.current().id, "now");
    await app.Trips.end(app.Trips.find("now"));
    assert.equal(app.Trips.current(), undefined);
    await app.Transactions.save([expense("tea", today, 20)]);
    assert.equal(app.Trips.tripOf(app.Transactions.find("tea")).id, "now");
    assert.equal(app.Trips.status({ from: app.addDays(today, 1), to: "" }), "upcoming");
    assert.equal(app.Trips.status({ from: "2020-01-01", to: app.addDays(today, -1) }), "past");
});

test("earlier tickets and hotels are suggested once", async () => {
    const { app } = await withTrip([
        expense("IndiGo", "2025-12-20", 4000, "Travel"), expense("IRCTC", "2025-12-22", 700, "Transport"),
        expense("Swiggy", "2025-12-22", 300), expense("Old hotel", "2025-06-01", 900, "Travel")
    ]);
    assert.equal(Array.from(app.Trips.possibleBookings(app.Trips.find("goa")), item => item.id).join(), "IRCTC,IndiGo");
    await app.Trips.save({ ...GOA, bookingsChecked: true });
    assert.equal(app.Trips.possibleBookings(app.Trips.find("goa")).length, 0);
});

test("the timeline and time of day add up to what was spent", async () => {
    const { app } = await withTrip([
        expense("flight", "2025-12-20", 4000, "Travel", { trip: "goa" }), expense("lunch", "2026-01-11", 500),
        expense("bar", "2026-01-12", 800, "Food", { time: "01:30" })
    ]);
    const summary = app.Trips.summarize(app.Trips.find("goa"));
    const { points } = app.Analytics.timeline({ ...summary, timeframe: "trip" }, app.Analytics.colourSlots(summary.transactions));
    assert.equal(points.length, 6);
    assert.equal(points[0].label, "Before");
    assert.equal(points.reduce((sum, point) => sum + point.value, 0), 5300);
    assert.equal(Array.from(app.Trips.dayParts(summary.transactions), part => part.total).join(), "0,4500,0,800");
});

test("trips are part of a backup", async () => {
    const { app } = await withTrip([expense("flight", "2025-12-20", 4000, "Travel", { trip: "goa" })]);
    const other = loadApp();
    const file = JSON.stringify({ trips: app.AppState.trips, transactions: app.AppState.transactions });
    await other.Backup.restore(other.Backup.parse(file));
    assert.equal(other.Trips.tripOf(other.Transactions.find("flight")).name, "Goa");
});
