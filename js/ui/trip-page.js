/* One trip: what it cost, where the money went and every payment. */

const TripPage = (() => {
    let tripId = null;
    let chartMode = "daily";
    let summary = null;

    const byId = id => document.getElementById(id);

    function open(id) {
        tripId = id;
        Router.markStale("trip");
        Router.show("trip");
    }

    function render() {
        const trip = Trips.find(tripId);
        if (!trip) return;
        summary = Trips.summarize(trip);
        const { transactions, status, spent } = summary;
        setText("tripTitle", trip.name);
        setText("tripPeriod", status === "current" ? `${tripProgress(summary)} · ${formatPeriod(trip)}` : tripProgress(summary));
        byId("endTripBtn").hidden = status !== "current";
        renderHero();
        renderMetrics();
        renderBookings();

        byId("tripCharts").hidden = !spent;
        byId("tripTransactions").innerHTML = transactions.map(item => transactionRow(item)).join("")
            || emptyState("card", "Nothing spent yet", "Payments made during the trip appear here by themselves.");
        if (!spent) return;
        const slots = Analytics.colourSlots(transactions);
        byId("tripCategories").innerHTML = categoryBreakdown(transactions, slots);
        byId("tripAccounts").innerHTML = accountBreakdown(transactions);
        Charts.whenVisible("trip", () => {
            drawSpending();
            drawCategoryDonut("tripCategoryChart", "tripDonutLabel", "tripDonutValue", Analytics.foldCategories(transactions, slots));
            drawDayParts();
        });
    }

    function renderHero() {
        const { total, refunded } = summary;
        setText("tripTotal", formatCurrency(total));
        setText("tripRefund", `After ${formatCurrency(refunded)} refunded`);
        byId("tripRefund").hidden = !refunded;
        byId("tripBudget").innerHTML = tripBudgetBar(summary);
    }

    function renderMetrics() {
        const { trip, transactions, perDay, before, left, daysLeft } = summary;
        const payments = transactions.filter(item => item.type === "expense");
        const [top] = groupExpenses(transactions, item => item.category);
        const biggest = payments.reduce((best, item) => (item.amount > best.amount ? item : best), { amount: 0 });
        const metrics = [["Per day", formatCurrency(Math.round(perDay)), "during the trip"]];
        if (trip.budget && daysLeft) metrics.push(["You can spend", formatCurrency(Math.max(0, Math.floor(left / daysLeft))), `a day for ${plural(daysLeft, "day")}`]);
        else metrics.push(["Payments", String(payments.length), "on this trip"]);
        metrics.push(["Booked before", formatCurrency(before), "paid in advance"]);
        metrics.push(top
            ? ["Biggest payment", formatCurrency(biggest.amount), biggest.merchant]
            : ["Biggest payment", "–", "nothing yet"]);
        byId("tripMetrics").innerHTML = metrics.map(([label, value, hint]) => `
            <div class="metric-card"><div class="metric-header"><span>${label}</span></div><strong>${value}</strong><small>${escapeHTML(hint)}</small></div>`).join("");
    }

    function renderBookings() {
        const bookings = Trips.possibleBookings(summary.trip);
        byId("tripBookingsCard").hidden = !bookings.length;
        byId("tripBookings").innerHTML = bookings.map(item => `
            <label class="booking-row">
                <input type="checkbox" value="${escapeHTML(item.id)}">
                <span class="settings-text"><strong>${escapeHTML(item.merchant)}</strong><span>${formatDate(item.date, "short")} · ${escapeHTML(item.category)}</span></span>
                <strong>${formatCurrency(item.amount)}</strong>
            </label>`).join("");
    }

    async function saveBookings() {
        const chosen = [...byId("tripBookings").querySelectorAll("input:checked")].map(input => Transactions.find(input.value));
        const { trip } = summary;
        await Transactions.save(chosen.map(item => ({ ...item, trip: trip.id })));
        await Trips.save({ ...trip, bookingsChecked: true });
        if (chosen.length) showToast(`${plural(chosen.length, "booking")} added to ${trip.name}`);
    }

    function drawSpending() {
        const { trip, transactions, spent } = summary;
        const slots = Analytics.colourSlots(transactions);
        const { points, monthly } = Analytics.timeline({ ...summary, timeframe: "trip" }, slots);
        const unit = monthly ? "month" : "day";
        if (chartMode === "daily") {
            setText("tripChartSubtitle", `Spending per ${unit} by category`);
            return drawStackedSpending("tripChart", "tripLegend", {
                points, groups: Analytics.foldCategories(transactions, slots), average: monthly ? 0 : summary.perDay
            });
        }
        const colors = Charts.theme();
        let running = 0;
        const datasets = [{ label: "Spent so far", color: colors.spending, line: true, area: true, data: points.map(point => (running += point.value)) }];
        // A budget far above the spending would flatten the line.
        const reference = trip.budget && trip.budget < 1.6 * spent ? trip.budget : 0;
        setText("tripChartSubtitle", "How the total grew");
        byId("tripLegend").innerHTML = chartLegend(datasets, reference && `Trip budget ${formatCurrency(trip.budget)}`);
        Charts.series("tripChart", { labels: points.map(point => point.label), datasets, reference });
    }

    function drawDayParts() {
        const parts = Trips.dayParts(summary.transactions);
        const busiest = parts.reduce((best, part) => (part.total > best.total ? part : best));
        const colors = Charts.theme();
        byId("tripDayPartNote").innerHTML = busiest.total
            ? `Most was spent in the <strong>${busiest.name.toLowerCase()}</strong> (${formatCurrency(busiest.total)}).`
            : "None of these payments has a time.";
        Charts.series("tripDayPartChart", {
            labels: parts.map(part => [part.name, part.hours]),
            datasets: [{
                label: "Spent", color: colors.highlight, data: parts.map(part => part.total),
                colors: parts.map(part => (part === busiest ? colors.spending : colors.highlight))
            }],
            showCaps: true
        });
    }

    async function remove() {
        const { trip } = summary;
        const confirmed = await confirmAction({
            title: `Delete ${trip.name}?`,
            message: "Only the trip is deleted. Its transactions stay in your history.",
            confirmLabel: "Delete trip"
        });
        if (!confirmed) return;
        Router.show("trips");
        await Trips.remove(trip.id);
        showToast("Trip deleted");
    }

    function init() {
        document.addEventListener("click", event => {
            const card = event.target.closest("[data-trip-id]");
            if (card) open(card.dataset.tripId);
        });
        byId("editTripBtn").addEventListener("click", () => TripForm.open(summary.trip));
        byId("deleteTripBtn").addEventListener("click", remove);
        byId("saveBookingsBtn").addEventListener("click", saveBookings);
        byId("endTripBtn").addEventListener("click", async () => {
            const { trip, total } = summary;
            await Trips.end(trip);
            showToast(`${trip.name} ended. It cost ${formatCurrency(total)}.`);
        });
        const modes = document.querySelectorAll("[data-trip-mode]");
        modes.forEach(button => button.addEventListener("click", () => {
            chartMode = button.dataset.tripMode;
            markActive(modes, item => item === button);
            Charts.whenVisible("trip", drawSpending);
        }));
    }

    return { init, open, render };
})();
