/* Added to the copy of the app that runs inside the website's phone. Fills it with example data on every
   visit and lets the page around it open screens and deliver example messages. */

const DEMO_ROWS = [
    // [days ago, type, amount, merchant, category, time, account]
    [0, "expense", 340, "Beach Shack", "Food", "09:10", "HDFC Bank X1234"],
    [1, "expense", 1890, "Fisherman's Wharf", "Food", "20:40", "ICICI Bank X5678"],
    [1, "expense", 950, "Scooter Hire", "Transport", "10:15", "HDFC Bank X1234"],
    [2, "expense", 2300, "Night Market", "Shopping", "21:30", "HDFC Bank X1234"],
    [2, "expense", 3200, "Dudhsagar Tour", "Entertainment", "08:00", "ICICI Bank X5678"],
    [2, "expense", 620, "Uber", "Transport", "07:20", "HDFC Bank X1234"],
    [5, "expense", 780, "Blinkit", "Groceries", "19:00", "HDFC Bank X1234"],
    [6, "expense", 2000, "Groww", "Investments", "09:00", "HDFC Bank X1234"],
    [7, "expense", 420, "Swiggy", "Food", "20:30", "HDFC Bank X1234"],
    [9, "expense", 1450, "Myntra", "Shopping", "16:20", "ICICI Bank X5678"],
    [10, "expense", 5000, "Zerodha", "Investments", "10:00", "HDFC Bank X1234"],
    [12, "expense", 1299, "Airtel", "Bills", "11:30", "HDFC Bank X1234"],
    [14, "income", 72000, "Acme Corp", "Salary", "09:00", "HDFC Bank X1234"],
    [16, "expense", 7400, "IndiGo", "Travel", "22:10", "ICICI Bank X5678"],
    [20, "expense", 2600, "DMart", "Groceries", "18:45", "HDFC Bank X1234"],
    [27, "expense", 860, "Apollo Pharmacy", "Health", "17:30", "HDFC Bank X1234"],
    [34, "expense", 3100, "Croma", "Shopping", "15:00", "ICICI Bank X5678"],
    [44, "income", 72000, "Acme Corp", "Salary", "09:00", "HDFC Bank X1234"],
    [46, "expense", 5000, "Groww", "Investments", "09:00", "HDFC Bank X1234"],
    [63, "expense", 5200, "Lake View Stay", "Travel", "14:00", "ICICI Bank X5678"],
    [62, "expense", 2100, "Ambrai", "Food", "20:00", "HDFC Bank X1234"]
];

window.Demo = {
    async reset() {
        const today = todayString();
        await Tracking.syncInbox(); // resolves once the app has started
        await Transactions.clear();
        for (const trip of [...AppState.trips]) await Trips.remove(trip.id);
        await Trips.save({ id: "demo-goa", name: "Goa", from: addDays(today, -2), to: addDays(today, 2), budget: 25000, bookingsChecked: true });
        await Trips.save({ id: "demo-udaipur", name: "Udaipur", from: addDays(today, -64), to: addDays(today, -61) });
        await Transactions.save(DEMO_ROWS.map(([daysAgo, type, amount, merchant, category, time, account], index) => ({
            id: `demo-${index}`, type, amount, merchant, category, time, account,
            date: addDays(today, -daysAgo), source: "sms",
            ...(merchant === "IndiGo" ? { trip: "demo-goa" } : {})
        })));
        this.show("home");
    },

    show(screen) {
        Modal.closeTop();
        if (screen === "trip") TripPage.open("demo-goa");
        else Router.show(screen);
    },

    /** @returns {"added"|"known"|"ignored"} */
    async receiveSms(address, body) {
        const message = { address, body, date: Date.now() };
        if (!MessageParser.parseSms(message)) return "ignored";
        const before = AppState.transactions.length;
        await Tracking.receiveSms(message);
        this.show("transactions");
        return AppState.transactions.length > before ? "added" : "known";
    },

    setAppearance: theme => Settings.setAppearance(theme)
};
