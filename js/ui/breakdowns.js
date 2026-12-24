/* Lists and legends that explain a set of transactions, shared by Analytics and the trip page. */

const NOTHING_SPENT = `<p class="card-empty">No spending in this period.</p>`;

function chartLegend(datasets, referenceLabel) {
    return datasets.map(({ label, color }) => `<span><i style="background:${color}"></i>${escapeHTML(label)}</span>`).join("")
        + (referenceLabel ? `<span><i class="dashed"></i>${referenceLabel}</span>` : "");
}

/** @param slots which chart colour each category has, from Analytics.colourSlots() */
function categoryBreakdown(transactions, slots) {
    const groups = groupExpenses(transactions, item => item.category);
    const spent = groups.reduce((sum, [, { total }]) => sum + total, 0);
    return groups.map(([category, { total, count }]) => {
        const share = percentOf(total, spent);
        const color = `var(--chart-${slots.has(category) ? slots.get(category) + 1 : "other"})`;
        return `
            <div class="cat-breakdown-item">
                <div class="cat-breakdown-top">
                    <div class="cat-breakdown-left">
                        <span class="cat-breakdown-swatch" style="background:${color}"></span>
                        <span class="cat-breakdown-icon">${getCategoryIcon(category)}</span>
                        <span class="cat-breakdown-name">${escapeHTML(category)}</span>
                        <span class="cat-breakdown-count">${count}×</span>
                    </div>
                    <div class="cat-breakdown-right">
                        <span class="cat-breakdown-amount">${formatCurrency(total)}</span>
                        <span class="cat-breakdown-pct">${share}%</span>
                    </div>
                </div>
                <div class="cat-progress-track"><div class="cat-progress-bar" style="width:${share}%;background-color:${color}"></div></div>
            </div>`;
    }).join("") || NOTHING_SPENT;
}

function accountBreakdown(transactions) {
    const groups = groupExpenses(transactions, item => item.account || "Not specified");
    const spent = groups.reduce((sum, [, { total }]) => sum + total, 0);
    const highest = groups[0]?.[1].total;
    return groups.map(([account, { total }]) => `
        <div class="account-row">
            ${getBankIcon(account)}
            <div class="account-row-body">
                <div class="account-row-top"><span>${escapeHTML(account)}</span><span>${formatCurrency(total)} <small>${percentOf(total, spent)}%</small></span></div>
                <div class="cat-progress-track"><div class="cat-progress-bar" style="width:${percentOf(total, highest)}%"></div></div>
            </div>
        </div>`).join("") || NOTHING_SPENT;
}

/** Donut whose centre shows the total, or the slice being touched. */
function drawCategoryDonut(canvasId, labelId, valueId, groups) {
    const total = groups.reduce((sum, group) => sum + group.total, 0);
    const showCenter = group => {
        setText(labelId, group ? group.name : "Total spent");
        setText(valueId, formatCurrency(group ? group.total : total));
    };
    showCenter(null);
    Charts.donut(canvasId, groups, showCenter);
}

/** Columns split by category, with the average as a dashed line. */
function drawStackedSpending(canvasId, legendId, { points, groups, average }) {
    const colors = Charts.theme();
    const datasets = groups.map(({ name, slot }) => ({
        label: name, color: colors.slot(slot), data: points.map(point => point.part(name))
    }));
    const reference = points.length > 1 ? average : 0;
    document.getElementById(legendId).innerHTML = chartLegend(datasets, reference && `Average ${formatCurrency(Math.round(average))}`);
    Charts.series(canvasId, {
        labels: points.map(point => point.label), datasets, stacked: true, reference,
        footer: items => `Total: ${formatCurrency(items.reduce((sum, item) => sum + item.raw, 0))}`
    });
}
