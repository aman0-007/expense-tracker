import test from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./load-app.js";

const NOW = Date.parse("2026-12-15T14:30:00+05:30");
const MINUTE = 60 * 1000;

/** An app wired to a fake phone. */
async function phone({ inbox = [] } = {}) {
    const app = loadApp();
    const device = { inbox, notifications: [] };
    Object.assign(app.Native, {
        hasSmsPermission: () => true,
        readInbox: async since => JSON.stringify(device.inbox.filter(message => message.date > since)),
        takeNotifications: () => device.notifications.splice(0)
    });
    await app.Tracking.start();
    return Object.assign(device, {
        app,
        amounts: () => Array.from(app.AppState.transactions, item => item.amount).sort((a, b) => a - b),
        notify(text, date = NOW, packageName = "com.phonepe.app") {
            device.notifications.push({ packageName, title: "PhonePe", text, date });
            return app.Tracking.collectNotifications();
        }
    });
}
const message = (id, body, date = NOW) => ({ id, address: "VK-SBIINB", body, date });
const debit = (id, amount, merchant, ref, date) => message(id, `Dear UPI user A/C X3407 debited by ${amount} on date 15Dec26 trf to ${merchant} Refno ${ref} -SBI`, date);

test("one payment announced by app and bank is stored once, whichever comes first", async () => {
    for (const smsFirst of [true, false]) {
        const device = await phone();
        const steps = [
            () => device.app.Tracking.receiveSms(debit(1, "189.00", "RELIANCE RETAIL", "625515721424", NOW + 5000)),
            () => device.notify("Paid ₹189.00 to Reliance Retail")
        ];
        for (const step of smsFirst ? steps : steps.reverse()) await step();
        assert.equal(device.app.AppState.transactions.length, 1);
        const [saved] = device.app.AppState.transactions;
        assert.equal(saved.source, "sms");
        assert.equal(saved.account, "SBI X3407");
    }
});

test("both alerts arriving at the same moment are still one payment", async () => {
    const device = await phone();
    await Promise.all([
        device.notify("Paid ₹189.00 to Reliance Retail"),
        device.app.Tracking.receiveSms(debit(1, "189.00", "RELIANCE RETAIL", "625515721424"))
    ]);
    assert.deepEqual(device.amounts(), [189]);
});

test("two equal payments on one day are both kept", async () => {
    const device = await phone({
        inbox: [debit(1, "20.00", "Metro", "111111111111"), debit(2, "20.00", "Metro", "222222222222", NOW + 5 * MINUTE)]
    });
    await device.app.Tracking.syncInbox();
    assert.deepEqual(device.amounts(), [20, 20]);
});

test("two equal payments, each with a notification and an SMS, become two transactions", async () => {
    const device = await phone();
    await device.notify("Paid ₹20.00 to Metro", NOW);
    await device.notify("Paid ₹20.00 to Metro", NOW + 5 * MINUTE);
    await device.app.Tracking.receiveSms(debit(1, "20.00", "Metro", "111111111111", NOW + 1000));
    await device.app.Tracking.receiveSms(debit(2, "20.00", "Metro", "222222222222", NOW + 5 * MINUTE + 1000));
    assert.deepEqual(device.amounts(), [20, 20]);
});

test("the live copy and the inbox copy of one SMS are the same message", async () => {
    const sms = debit(7, "75.00", "Cafe", "333333333333");
    const device = await phone();
    await device.app.Tracking.receiveSms({ ...sms, id: undefined });
    device.inbox.push({ ...sms, date: NOW + 4000, sentAt: NOW });
    await device.app.Tracking.syncInbox({ full: true });
    await device.app.Tracking.syncInbox({ full: true });
    assert.deepEqual(device.amounts(), [75]);
});

test("editing or deleting an SMS transaction survives a full sync", async () => {
    const device = await phone({ inbox: [debit(1, "81.00", "Qux", "444444444444"), debit(2, "82.00", "Bar", "555555555555")] });
    const { Transactions, Tracking, AppState } = device.app;
    await Tracking.syncInbox();
    await Transactions.remove([AppState.transactions.find(item => item.amount === 81)]);
    await Transactions.save([{ ...AppState.transactions[0], merchant: "Renamed", amount: 90, category: "Food" }]);
    await Tracking.syncInbox({ full: true });
    assert.deepEqual(device.amounts(), [90]);
    assert.equal(AppState.transactions[0].merchant, "Renamed");
});

test("transactions imported by older versions are recognised", async () => {
    const device = await phone({ inbox: [debit(55, "81.00", "Qux", "444444444444"), debit(56, "40.00", "Live", "666666666666")] });
    const old = { type: "expense", category: "Food", date: "2026-12-15", time: "14:30", account: "SBI X3407", source: "sms", createdAt: new Date(NOW).toISOString() };
    await device.app.Transactions.save([
        { ...old, id: "a", amount: 81, merchant: "Edited by user", smsId: "55" },
        { ...old, id: "b", amount: 40, merchant: "Live", smsId: "VK-SBIINB_40_2026-12-15" }
    ]);
    await device.app.Tracking.syncInbox({ full: true });
    assert.deepEqual(device.amounts(), [40, 81]);
    assert.equal(device.app.AppState.transactions.find(item => item.id === "a").merchant, "Edited by user");
});

test("a payment typed in by hand is not added again from its SMS", async () => {
    const device = await phone();
    await device.app.Transactions.save([{ id: "m", type: "expense", amount: 60, merchant: "Tea with Ravi", category: "Food", date: "2026-12-15", source: "manual", createdAt: new Date(NOW).toISOString() }]);
    await device.app.Tracking.receiveSms(debit(1, "60.00", "TEA STALL", "777777777777", NOW - MINUTE));
    assert.deepEqual(device.amounts(), [60]);
    assert.equal(device.app.AppState.transactions[0].merchant, "Tea with Ravi");
});

test("switching tracking off stops it", async () => {
    const device = await phone();
    await device.app.Tracking.setSmsEnabled(false);
    device.app.Tracking.setNotificationsEnabled(false);
    await device.app.Tracking.receiveSms(debit(1, "78.00", "Bar", "888888888888"));
    await device.notify("Paid ₹77.00 to Foo");
    assert.deepEqual(device.amounts(), []);
});

test("clearing everything is not undone by the next automatic sync", async () => {
    const device = await phone({ inbox: [debit(1, "81.00", "Qux", "444444444444")] });
    await device.app.Tracking.syncInbox();
    await device.app.Transactions.clear();
    await device.app.Tracking.syncInbox();
    assert.deepEqual(device.amounts(), []);
    await device.app.Tracking.syncInbox({ full: true }); // asked for explicitly
    assert.deepEqual(device.amounts(), [81]);
});

test("sample data makes way for the first real transaction", async () => {
    const device = await phone();
    await device.app.Transactions.save(device.app.generateSampleTransactions());
    await device.app.Tracking.receiveSms(debit(1, "78.00", "Bar", "888888888888"));
    assert.deepEqual(device.amounts(), [78]);
});

test("a large inbox is filed quickly", async () => {
    const inbox = Array.from({ length: 5000 }, (_, i) => debit(i, `${10 + (i % 900)}.00`, `Shop ${i}`, String(100000000000 + i), NOW - i * 3600 * 1000));
    const device = await phone({ inbox });
    const started = performance.now();
    await device.app.Tracking.syncInbox({ full: true });
    assert.equal(device.app.AppState.transactions.length, 5000);
    assert.ok(performance.now() - started < 5000);
});
