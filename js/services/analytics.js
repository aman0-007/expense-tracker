/* Pure calculations behind the Analytics page. */

const Analytics = {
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
        const transactions = transactionsBetween(period.from, period.to);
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
    timeline({ transactions, from, to, days, timeframe }) {
        const monthly = days > 92;
        const totals = new Map(groupExpenses(transactions, item => (monthly ? item.date.slice(0, 7) : item.date)));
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
        for (const point of points) point.value = totals.get(point.key)?.total || 0;
        return { monthly, points };
    },

    /** Spending from Monday to Sunday. */
    weekdays(transactions) {
        const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(name => ({ name, total: 0 }));
        for (const item of transactions) {
            if (item.type === "expense") days[(parseDate(item.date).getDay() + 6) % 7].total += item.amount;
        }
        return days;
    }
};
