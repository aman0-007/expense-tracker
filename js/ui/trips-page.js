/* The list of trips, and the trip card that Overview shows too. */

function formatPeriod({ from, to }) {
    if (from === to) return formatDate(from);
    return to ? `${formatDate(from, "short")} – ${formatDate(to)}` : `Since ${formatDate(from)}`;
}

function tripProgress({ status, trip, days, length }) {
    if (status === "upcoming") return `Starts ${formatDate(trip.from, "short")}`;
    if (status === "past") return `${formatPeriod(trip)} · ${plural(days, "day")}`;
    return length ? `Day ${days} of ${length}` : `Day ${days}`;
}

function tripBudgetBar({ trip, total, left }) {
    if (!trip.budget) return "";
    const used = Math.max(0, percentOf(total, trip.budget));
    return `
        <span class="progress-track"><span class="progress-bar ${left < 0 ? "over" : ""}" style="width:${Math.min(100, used)}%"></span></span>
        <span class="trip-card-row"><span>${used}% of ${formatCurrency(trip.budget)}</span><span>${formatCurrency(Math.abs(left))} ${left < 0 ? "over" : "left"}</span></span>`;
}

function tripCard(summary) {
    const { trip, status, total } = summary;
    return `
        <button type="button" class="trip-card" data-trip-id="${escapeHTML(trip.id)}">
            <span class="trip-card-main">
                <span class="settings-icon">${icon("trip")}</span>
                <span class="settings-text"><strong>${escapeHTML(trip.name)}</strong><span>${tripProgress(summary)}</span></span>
                <span class="trip-card-total">${status === "current" ? `<span class="status-badge surplus">Now</span>` : ""}<strong>${formatCurrency(total)}</strong></span>
            </span>
            ${tripBudgetBar(summary)}
        </button>`;
}

const TripsPage = {
    COMPARED: 6,

    render() {
        const summaries = Trips.withTransactions().map(({ trip, transactions }) => Trips.summarize(trip, transactions));
        document.getElementById("tripList").innerHTML = summaries.map(tripCard).join("")
            || emptyState("trip", "No trips yet", "Start one when you travel and its spending is added up for you.");
        const compared = summaries.filter(({ total }) => total > 0).slice(0, this.COMPARED).reverse();
        document.getElementById("tripCompareCard").hidden = compared.length < 2;
        if (compared.length > 1) this.drawComparison(compared);
    },

    drawComparison(compared) {
        const costliest = compared.reduce((best, item) => (item.total > best.total ? item : best));
        document.getElementById("tripCompareNote").innerHTML =
            `<strong>${escapeHTML(costliest.trip.name)}</strong> cost the most, at ${formatCurrency(costliest.total)} for ${plural(costliest.days, "day")}.`;
        Charts.whenVisible("trips", () => {
            const colors = Charts.theme();
            const short = name => (name.length > 9 ? `${name.slice(0, 8)}…` : name);
            Charts.series("tripCompareChart", {
                labels: compared.map(({ trip }) => short(trip.name)),
                datasets: [{
                    label: "Total", color: colors.highlight, data: compared.map(({ total }) => total),
                    colors: compared.map(item => (item === costliest ? colors.spending : colors.highlight))
                }],
                showCaps: true,
                footer: ([item]) => (item ? `${formatCurrency(Math.round(compared[item.dataIndex].perDay))} a day` : "")
            });
        });
    }
};
