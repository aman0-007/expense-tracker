const AnalyticsPage = (() => {
    let summary = null;

    function render() {
        summary = Analytics.summarize(AppState.analytics.timeframe);
        renderMetrics();
        renderCategoryList();
        renderAccountList();
        renderTopExpenses();
        renderInsights();
        renderCharts();
    }

    async function renderCharts() {
        try {
            await Charts.load();
        } catch (error) {
            console.error(error); // the figures above are already on screen
            return;
        }
        // Let the page paint first, and skip the work if the user has already moved on.
        requestAnimationFrame(() => {
            if (AppState.currentPage !== "analysis") return Router.markStale("analysis");
            drawSpending();
            drawCategories();
            drawCashflow();
            drawWeekdays();
            drawAccounts();
        });
    }

    function renderMetrics() {
        const { transactions, income, expenses, balance, days, budget, label } = summary;
        const deposits = transactions.filter(item => item.type === "income").length;
        setText("analysis-period", label);
        setText("analysis-tx-count", plural(transactions.length, "transaction"));
        setText("analysis-expense", formatCurrency(expenses));
        setText("analysis-daily-avg", `${formatCurrency(Math.round(expenses / days))} a day`);
        setText("analysis-income", formatCurrency(income));
        setText("analysis-income-count", plural(deposits, "deposit"));
        setText("analysis-net-savings", formatSigned(balance));

        const badge = document.getElementById("analysis-savings-rate");
        badge.className = `status-badge ${balance < 0 ? "deficit" : "surplus"}`;
        badge.textContent = income > 0
            ? `${percentOf(Math.abs(balance), income)}% ${balance < 0 ? "deficit" : "saved"}`
            : expenses > 0 ? "No income" : "Balanced";

        const used = percentOf(expenses, budget);
        setText("analysis-budget-percent", `${used}%`);
        setText("analysis-budget-left", expenses > budget
            ? `${formatCurrency(Math.round(expenses - budget))} over`
            : `${formatCurrency(Math.round(budget - expenses))} left`);
        const fill = document.getElementById("budgetProgressFill");
        fill.style.width = `${Math.min(100, used)}%`;
        fill.className = `mini-progress-fill ${used >= 100 ? "danger" : used >= 80 ? "warning" : ""}`;
    }

    function drawSpending() {
        const { points, monthly } = Analytics.timeline(summary);
        const cumulative = AppState.analytics.chartMode === "cumulative";
        const active = points.filter(point => point.value > 0);
        const peak = active.reduce((best, point) => (point.value > best.value ? point : best), { value: 0 });
        const unit = monthly ? "month" : "day";
        let running = 0;

        setText("spendingChartSubtitle", cumulative ? "Running total for the period" : `Spending per ${unit}`);
        setText("modeBtnBar", monthly ? "Monthly" : "Daily");
        setText("stripPeakLabel", `Peak ${unit}`);
        setText("stripAvgLabel", `Avg per active ${unit}`);
        setText("stripActiveLabel", `Active ${unit}s`);
        setText("stripPeak", peak.value ? formatCurrency(Math.round(peak.value)) : "–");
        setText("stripAvg", active.length ? formatCurrency(Math.round(summary.expenses / active.length)) : "–");
        setText("stripActive", String(active.length));

        Charts.series("spendingChart", {
            type: cumulative ? "line" : "bar",
            labels: points.map(point => point.label),
            data: points.map(point => (cumulative ? (running += point.value) : point.value)),
            colors: Charts.theme().accent,
            prefix: cumulative ? "Total: " : "Spent: "
        });
    }

    function drawCategories() {
        const groups = groupExpenses(summary.transactions, item => item.category);
        const showCenter = index => {
            setText("donutLabel", index === null ? "Total spent" : groups[index][0]);
            setText("donutValue", formatCurrency(index === null ? summary.expenses : groups[index][1].total));
        };
        showCenter(null);
        Charts.donut("categoryChart", {
            labels: groups.map(([name]) => name),
            data: groups.map(([, { total }]) => total),
            onSelect: showCenter
        });
    }

    function drawCashflow() {
        const { income, expenses, balance } = summary;
        const colors = Charts.theme();
        Charts.series("cashflowChart", {
            labels: ["Money in", "Money out", balance < 0 ? "Overspent" : "Kept"],
            data: [income, expenses, Math.abs(balance)],
            colors: [colors.income, colors.accent, balance < 0 ? colors.expense : colors.savings]
        });
    }

    function drawWeekdays() {
        const days = Analytics.weekdays(summary.transactions);
        const busiest = days.reduce((best, day) => (day.total > best.total ? day : best));
        const weekend = percentOf(days[5].total + days[6].total, summary.expenses);
        document.getElementById("weekdayHabit").innerHTML = summary.expenses
            ? `You spend most on <strong>${busiest.name}</strong> (${formatCurrency(busiest.total)}). Weekends make up <strong>${weekend}%</strong> of spending.`
            : "No spending in this period yet.";
        const colors = Charts.theme();
        Charts.series("weekdayChart", {
            labels: days.map(day => day.name),
            data: days.map(day => day.total),
            colors: days.map(day => (day === busiest ? colors.accent : `${colors.accent}80`))
        });
    }

    const accountGroups = () => groupExpenses(summary.transactions, item => item.account || "Not specified");

    function drawAccounts() {
        const groups = accountGroups().slice(0, 6);
        document.getElementById("accountsChart").parentElement.style.height = `${Math.max(90, groups.length * 36 + 34)}px`;
        Charts.series("accountsChart", {
            labels: groups.map(([name]) => name),
            data: groups.map(([, { total }]) => total),
            colors: Charts.theme().palette,
            horizontal: true
        });
    }

    function renderCategoryList() {
        const groups = groupExpenses(summary.transactions, item => item.category);
        document.getElementById("category-legend").innerHTML = groups.map(([category, { total, count }], index) => {
            const share = percentOf(total, summary.expenses);
            const color = `var(--chart-${(index % 10) + 1})`;
            return `
                <div class="cat-breakdown-item">
                    <div class="cat-breakdown-top">
                        <div class="cat-breakdown-left">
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
        }).join("") || `<p class="card-empty">No spending in this period.</p>`;
    }

    function renderAccountList() {
        document.getElementById("accountsList").innerHTML = accountGroups().map(([account, { total }]) => `
            <div class="account-pill">
                <span class="account-pill-name">${getBankIcon(account)}<span>${escapeHTML(account)}</span></span>
                <span class="account-pill-amt">${formatCurrency(total)} <small>${percentOf(total, summary.expenses)}%</small></span>
            </div>`).join("") || `<p class="card-empty">No spending in this period.</p>`;
    }

    function renderTopExpenses() {
        const top = summary.transactions.filter(item => item.type === "expense").sort((a, b) => b.amount - a.amount).slice(0, 4);
        document.getElementById("topTransactions").innerHTML = top.map(item => transactionRow(item)).join("")
            || `<p class="card-empty">No spending in this period.</p>`;
    }

    function insights() {
        const { income, expenses, balance, budget, days, timeframe, transactions } = summary;
        if (!expenses) return [["target", "income", "No spending in this period yet."]];

        const scope = timeframe === "month" ? "your monthly budget" : "your budget for this period";
        const [[topName, topGroup]] = groupExpenses(transactions, item => item.category);
        const list = [
            expenses > budget
                ? ["alert", "expense", `You are <strong>${formatCurrency(Math.round(expenses - budget))}</strong> over ${scope}.`]
                : ["target", "income", `You have used <strong>${percentOf(expenses, budget)}%</strong> of ${scope}.`],
            ["chart", "accent", `<strong>${escapeHTML(topName)}</strong> is your biggest category at <strong>${percentOf(topGroup.total, expenses)}%</strong> of spending.`]
        ];
        if (timeframe === "month" && days >= 5) {
            const now = new Date();
            const monthDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
            const forecast = Math.round((expenses / days) * monthDays);
            list.push(["trend", forecast > budget ? "expense" : "savings", `At this pace you will spend about <strong>${formatCurrency(forecast)}</strong> by month end.`]);
        }
        if (income > 0) {
            list.push(balance >= 0
                ? ["wallet", "income", `You kept <strong>${percentOf(balance, income)}%</strong> of what you earned.`]
                : ["wallet", "expense", `You spent <strong>${formatCurrency(-balance)}</strong> more than you earned.`]);
        }
        return list;
    }

    function renderInsights() {
        document.getElementById("insights").innerHTML = insights().map(([iconName, tone, text]) => `
            <div class="insight-card">
                <div class="insight-icon ${tone}">${icon(iconName)}</div>
                <p>${text}</p>
            </div>`).join("");
    }

    function init() {
        const tabs = document.querySelectorAll("[data-timeframe]");
        tabs.forEach(tab => tab.addEventListener("click", () => {
            AppState.analytics.timeframe = tab.dataset.timeframe;
            markActive(tabs, item => item === tab);
            render();
        }));
        const modes = document.querySelectorAll("[data-mode]");
        modes.forEach(button => button.addEventListener("click", async () => {
            AppState.analytics.chartMode = button.dataset.mode;
            markActive(modes, item => item === button);
            await Charts.load();
            drawSpending();
        }));
    }

    return { init, render };
})();
