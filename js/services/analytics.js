/* Pure calculations behind the Analytics page. */

const Analytics = {
    MAX_COLOURS: 6,

    /** Which chart colour each category gets. The biggest categories of all time have fixed colours. When given
        a smaller set, e.g. one trip, its own biggest categories fill the colours the fixed ones leave free. */
    colourSlots(transactions = AppState.transactions) {
        const biggest = list => groupExpenses(list, item => item.category)
            .map(([name]) => name).filter(name => name !== "Other").slice(0, this.MAX_COLOURS);
        const fixed = new Map(biggest(AppState.transactions).map((name, slot) => [name, slot]));
        if (transactions === AppState.transactions) return fixed;
        const names = biggest(transactions);
        const slots = new Map(names.filter(name => fixed.has(name)).map(name => [name, fixed.get(name)]));
        const free = Array.from({ length: this.MAX_COLOURS }, (_, slot) => slot).filter(slot => ![...slots.values()].includes(slot));
        for (const name of names) if (!slots.has(name)) slots.set(name, free.shift());
        return slots;
    },

    /** Coloured categories in colour order, then everything else together as "Other". */
    foldCategories(transactions, slots = this.colourSlots()) {
        const totals = new Map(groupExpenses(transactions, item => item.category));
        const groups = [...slots].sort(([, a], [, b]) => a - b).map(([name, slot]) => ({ name, slot, total: totals.get(name)?.total || 0 }));
        const other = [...totals].reduce((sum, [name, { total }]) => (slots.has(name) ? sum : sum + total), 0);
        return [...groups, { name: "Other", slot: null, total: other }].filter(group => group.total > 0);
    },

    /** "week" and "30days" are exact day counts that include today, matching the bars on the chart. */
    period(timeframe) {
        const today = todayString();
        if (timeframe === "month") return { from: startOfMonth(), to: today, label: DATE_FORMATS.month.format(new Date()) };
        if (timeframe === "week") return { from: addDays(today, -6), to: today, label: "Last 7 days" };
        if (timeframe === "30days") return { from: addDays(today, -29), to: today, label: "Last 30 days" };
        const first = AppState.transactions.at(-1)?.date;
        return { from: first && first < today ? first : today, to: today, label: "All time" };
    },

    summarize(timeframe) {
        const period = this.period(timeframe);
        const transactions = transactionsBetween(period.from, period.to).filter(item => flowOf(item) !== "transfer");
        const days = daysBetween(period.from, period.to) + 1;
        const { budget } = AppState.settings;
        return {
            ...period, timeframe, transactions, days,
            ...getTotals(transactions),
            // The budget is monthly; longer or shorter periods get their share of it.
            budget: timeframe === "month" ? budget : (budget * days) / 30
        };
    },

    /** Spending per day, or per month once days would be too thin to read. */
    timeline({ transactions, from, to, days, timeframe }, slots = this.colourSlots()) {
        const monthly = days > 92;
        // A trip can include payments made before or after it; those get a column of their own.
        const keyOf = ({ date }) => (date < from ? "Before" : date > to ? "After" : monthly ? date.slice(0, 7) : date);
        const totals = new Map(groupExpenses(transactions, keyOf));
        const parts = new Map(groupExpenses(transactions, item => `${keyOf(item)}|${slots.has(item.category) ? item.category : "Other"}`));
        const points = [];
        if (monthly) {
            for (let month = from.slice(0, 7); month <= to.slice(0, 7); month = addDays(`${month}-01`, 32).slice(0, 7)) {
                points.push({ key: month, label: formatDate(`${month}-01`, "monthShort") });
            }
        } else {
            const style = timeframe === "week" ? "weekday" : "short";
            for (let date = from; date <= to; date = addDays(date, 1)) {
                points.push({ key: date, label: timeframe === "month" ? String(Number(date.slice(8))) : formatDate(date, style) });
            }
        }
        if (totals.has("Before")) points.unshift({ key: "Before", label: "Before" });
        if (totals.has("After")) points.push({ key: "After", label: "After" });
        for (const point of points) {
            point.value = totals.get(point.key)?.total || 0;
            point.part = category => parts.get(`${point.key}|${category}`)?.total || 0;
        }
        return { monthly, points };
    },

    /** Running total of the period before, day by day, for as many days as have passed in this one. */
    previousRunningTotal({ timeframe, from, days }) {
        if (timeframe === "all") return null;
        const start = timeframe === "month" ? `${addDays(from, -1).slice(0, 7)}-01` : addDays(from, -days);
        const lastDay = addDays(from, -1);
        const totals = new Map(groupExpenses(transactionsBetween(start, lastDay), item => item.date));
        if (!totals.size) return null;
        let running = 0;
        return Array.from({ length: days }, (_, index) => {
            const date = addDays(start, index);
            return date > lastDay ? null : (running += totals.get(date)?.total || 0);
        });
    },

    /** Net amount per broker, fund or deposit as [name, amount] pairs, largest first. */
    investments(transactions) {
        const totals = new Map();
        for (const item of transactions) {
            if (flowOf(item) !== "investment") continue;
            totals.set(item.merchant, (totals.get(item.merchant) || 0) + (item.type === "expense" ? item.amount : -item.amount));
        }
        return [...totals].sort(([, a], [, b]) => b - a);
    },

    /** Income and spending for this month and the ones before it, oldest first. */
    months(count = 6) {
        let month = todayString().slice(0, 7);
        const result = [];
        while (result.length < count) {
            const totals = getTotals(transactionsBetween(`${month}-01`, `${month}-31`));
            result.unshift({ label: formatDate(`${month}-01`, "monthShort"), ...totals });
            month = addDays(`${month}-01`, -1).slice(0, 7);
        }
        return result;
    },

    /** Whole weeks, Monday first, ending with the current one. */
    calendar(weeks = 5) {
        const today = todayString();
        const start = addDays(startOfWeek(), -7 * (weeks - 1));
        const totals = new Map(groupExpenses(transactionsBetween(start, today), item => item.date));
        return Array.from({ length: weeks * 7 }, (_, index) => {
            const date = addDays(start, index);
            return { date, isFuture: date > today, total: 0, count: 0, ...totals.get(date) };
        });
    },

    /** Spending from Monday to Sunday. */
    weekdays(transactions) {
        const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(name => ({ name, total: 0 }));
        for (const item of transactions) {
            if (flowOf(item) === "expense") days[(parseDate(item.date).getDay() + 6) % 7].total += item.amount;
        }
        return days;
    }
};
