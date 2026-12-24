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

const hdfcDebit = (id, amount, to, ref, date) => ({ id, address: "VM-HDFCBK", body: `Sent Rs.${amount} From HDFC Bank A/C *1234 To ${to} On 15/12/26 Ref ${ref}`, date });
const sbiCredit = (id, amount, from, ref, date) => ({ id, address: "VK-SBIINB", body: `Dear SBI User, your A/c X3407-credited by Rs.${amount} on 15Dec26 transfer from ${from} Ref No ${ref} -SBI`, date });
const flows = app => Array.from(app.AppState.transactions, item => app.flowOf(item)).sort().join();

test("a transfer between own accounts is neither income nor spending", async () => {
    const device = await phone({ inbox: [hdfcDebit(1, "5000.00", "AMAN", "999999999999", NOW), sbiCredit(2, "5000.00", "AMAN", "999999999999", NOW + MINUTE)] });
    await device.app.Tracking.syncInbox();
    assert.equal(flows(device.app), "transfer,transfer");
    const { income, expenses } = device.app.getTotals(device.app.AppState.transactions);
    assert.equal(income + expenses, 0);
    // The user can overrule it, for both sides, and it stays that way.
    await device.app.Transactions.save(device.app.Transfers.setByHand(device.app.AppState.transactions[0], false));
    await device.app.Transactions.linkTransfers();
    assert.equal(flows(device.app), "expense,income");
});

test("lookalikes are not taken for transfers", async () => {
    for (const inbox of [
        [hdfcDebit(1, "500.00", "RAVI", "111111111111", NOW), sbiCredit(2, "500.00", "MEENA", "222222222222", NOW + MINUTE)], // different references
        [hdfcDebit(1, "500.00", "SWIGGY", "none", NOW), sbiCredit(2, "500.00", "MEENA", "222222222222", NOW + MINUTE)], // a shop
        [hdfcDebit(1, "500.00", "RAVI", "none", NOW), sbiCredit(2, "500.00", "MEENA", "222222222222", NOW + 60 * MINUTE)], // far apart
        [{ ...sbiCredit(1, "500.00", "RAVI", "333333333333", NOW + MINUTE) }, debit(2, "500.00", "RAVI", "333333333333", NOW)] // reversal on one account
    ]) {
        const device = await phone({ inbox });
        await device.app.Tracking.syncInbox();
        assert.equal(flows(device.app), "expense,income", inbox[0].body);
    }
});

test("marking one side by hand also marks the other", async () => {
    const device = await phone({ inbox: [hdfcDebit(1, "700.00", "SELF", "111111111111", NOW), sbiCredit(2, "700.00", "SELF", "222222222222", NOW + 60 * MINUTE)] });
    const { app } = device;
    await app.Tracking.syncInbox();
    await app.Transactions.save(app.Transfers.setByHand(app.AppState.transactions[0], true));
    assert.equal(flows(app), "transfer,transfer");
});

test("a corrected category is used the next time, also under a new name and after a backup", async () => {
    const device = await phone();
    const { app } = device;
    await app.Tracking.receiveSms(debit(1, "50.00", "NIMAI DAS AGENCY", "111111111111"));
    const [before] = app.AppState.transactions;
    assert.equal(before.category, "Other");
    const after = { ...before, merchant: "Milk man", category: "Groceries" };
    await app.Transactions.save([after]);
    assert.equal(await app.CategoryMemory.learn(before, after), true);
    await app.Tracking.receiveSms(debit(2, "60.00", "Nimai Das Agency", "222222222222", NOW + MINUTE));
    assert.equal(app.AppState.transactions.find(item => item.amount === 60).category, "Groceries");

    const other = loadApp();
    const file = JSON.stringify({ transactions: [], learnedCategories: app.CategoryMemory.toJSON() });
    await other.Backup.restore(other.Backup.parse(file));
    assert.equal(other.CategoryMemory.recall("expense", "nimai das agency"), "Groceries");

    // A made-up name such as "SBI Payment" stands for many shops, so nothing is learned from it.
    assert.equal(await app.CategoryMemory.learn({ ...before, merchant: "SBI Payment" }, { ...before, merchant: "SBI Payment", category: "Food" }), false);
});

test("restoring a backup on a phone that already read its inbox does not double anything", async () => {
    const inbox = [debit(1, "50.00", "SWIGGY", "111111111111"), debit(2, "60.00", "RAVI", "222222222222", NOW + MINUTE)];
    const old = (await phone({ inbox })).app;
    await old.Tracking.syncInbox();
    await old.Transactions.save(old.AppState.transactions.map(item => ({ ...item, note: "mine" })));
    const { app } = await phone({ inbox });
    await app.Tracking.syncInbox();
    await app.Transactions.save([{ id: "cash", type: "expense", amount: 5, category: "Food", date: "2026-01-01" }]);
    await app.Backup.restore(app.Backup.parse(JSON.stringify({ transactions: old.AppState.transactions })));
    assert.equal(app.AppState.transactions.length, 3);
    assert.equal(app.AppState.transactions.filter(item => item.note === "mine").length, 2);
});
