/* Trips. Which trip a transaction belongs to is worked out from its date, so changing a trip's dates
   sorts everything again. Only the user's own choice is stored, as transaction.trip. */

const Trips = (() => {
    const NOT_ON_A_TRIP = "none";
    // Regular payments that happen to fall on a trip day. The user can still add them by hand.
    const EVERYDAY_CATEGORIES = new Set(["Bills", "Investments"]);
    const BOOKING_WINDOW_DAYS = 90;
    const BOOKING_MERCHANT = /irctc|railway|redbus|abhibus|flight|airline|hotel/i;
    const DAY_PARTS = [["Morning", "5–12", 5], ["Afternoon", "12–5", 12], ["Evening", "5–9", 17], ["Night", "9–5", 21]];

    const lastDay = trip => trip.to || "9999-12-31";
    const covers = (trip, date) => date >= trip.from && date <= lastDay(trip);
    const find = id => AppState.trips.find(trip => trip.id === id);

    /** Returns a clean trip, or null when the essentials are missing. Used for stored and imported data. */
    function normalize(raw) {
        const name = String(raw?.name ?? "").trim();
        if (!raw?.id || !name || !isValidDateString(raw.from)) return null;
        return {
            id: String(raw.id),
            name,
            from: raw.from,
            to: isValidDateString(raw.to) && raw.to >= raw.from ? raw.to : "",
            budget: Number(raw.budget) > 0 ? Number(raw.budget) : 0,
            endedByHand: Boolean(raw.endedByHand),
            bookingsChecked: Boolean(raw.bookingsChecked)
        };
    }

    /** Newest first. */
    function setAll(list) {
        const trips = (Array.isArray(list) ? list : []).map(normalize).filter(Boolean);
        AppState.trips = trips.sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : 0));
    }

    async function store(list) {
        setAll(list);
        await Database.setSetting("trips", AppState.trips);
        Router.refresh();
    }

    const save = trip => store([...AppState.trips.filter(item => item.id !== trip.id), trip]);
    const remove = id => store(AppState.trips.filter(trip => trip.id !== id));
    /** The trip is over at once, but the rest of today still counts towards it. */
    const end = trip => save({ ...trip, to: todayString(), endedByHand: true });

    /** @returns the trip whose dates clash with this one, if any */
    function overlapping(trip) {
        return AppState.trips.find(other => other.id !== trip.id && other.from <= lastDay(trip) && trip.from <= lastDay(other));
    }

    function automaticTrip(transaction) {
        if (flowOf(transaction) !== "expense" || EVERYDAY_CATEGORIES.has(transaction.category)) return undefined;
        return AppState.trips.find(trip => covers(trip, transaction.date));
    }

    /** The user's choice wins. A choice pointing to a deleted trip no longer counts. */
    function tripOf(transaction) {
        if (transaction.trip === NOT_ON_A_TRIP) return undefined;
        return (transaction.trip && find(transaction.trip)) || automaticTrip(transaction);
    }

    function status(trip) {
        const today = todayString();
        if (trip.from > today) return "upcoming";
        return lastDay(trip) < today || (trip.endedByHand && trip.to === today) ? "past" : "current";
    }

    function current() {
        return AppState.trips.find(trip => status(trip) === "current");
    }

    /** Net cost: what was spent less any refund the user added to the trip. */
    function totals(transactions) {
        const { income, expenses } = getTotals(transactions);
        return { spent: expenses, refunded: income, total: expenses - income };
    }

    /** Every trip with its transactions, reading the history only once. */
    function withTransactions() {
        const groups = new Map(AppState.trips.map(trip => [trip.id, []]));
        if (groups.size) {
            for (const item of AppState.transactions) {
                const trip = tripOf(item);
                if (trip && flowOf(item) !== "transfer") groups.get(trip.id).push(item);
            }
        }
        return AppState.trips.map(trip => ({ trip, transactions: groups.get(trip.id) }));
    }

    function summarize(trip, transactions = AppState.transactions.filter(item => tripOf(item) === trip && flowOf(item) !== "transfer")) {
        const today = todayString();
        const state = status(trip);
        const until = state === "past" ? trip.to : state === "current" ? today : trip.from;
        const days = daysBetween(trip.from, until) + 1;
        const expenses = transactions.filter(item => item.type === "expense");
        const sum = items => items.reduce((total, item) => total + item.amount, 0);
        const { spent, refunded, total } = totals(transactions);
        const daysLeft = state === "current" && trip.to ? daysBetween(today, trip.to) + 1 : 0;
        return {
            trip, transactions, status: state, days, daysLeft, spent, refunded, total,
            length: trip.to ? daysBetween(trip.from, trip.to) + 1 : 0,
            from: trip.from, to: until,
            // Tickets and hotels paid beforehand say nothing about what a day costs.
            before: sum(expenses.filter(item => item.date < trip.from)),
            perDay: sum(expenses.filter(item => item.date >= trip.from && item.date <= until)) / days,
            left: trip.budget - total
        };
    }

    /** Tickets and hotels paid for shortly before the trip that belong to no trip yet. */
    function possibleBookings(trip) {
        if (trip.bookingsChecked) return [];
        const earliest = addDays(trip.from, -BOOKING_WINDOW_DAYS);
        return AppState.transactions.filter(item => item.date < trip.from && item.date >= earliest
            && item.trip === undefined && flowOf(item) === "expense" && !automaticTrip(item)
            && (item.category === "Travel" || BOOKING_MERCHANT.test(item.merchant)));
    }

    /** Spending by time of day, for transactions whose time is known. */
    function dayParts(transactions) {
        const parts = DAY_PARTS.map(([name, hours]) => ({ name, hours, total: 0 }));
        for (const { type, time, amount } of transactions) {
            if (type !== "expense" || !time) continue;
            const hour = Number(time.slice(0, 2));
            const index = DAY_PARTS.findLastIndex(([, , start]) => hour >= start);
            parts.at(index).total += amount; // -1, before 5 AM, is still the night
        }
        return parts;
    }

    return {
        NOT_ON_A_TRIP, find, setAll, save, remove, end, overlapping, tripOf, status, current,
        withTransactions, summarize, possibleBookings, dayParts
    };
})();
