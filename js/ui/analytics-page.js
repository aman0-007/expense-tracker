const AnalyticsPage = (() => {
    let summary = null;

    function render() {
        summary = Analytics.summarize(AppState.analytics.timeframe);
        renderMetrics();
        document.getElementById("category-legend").innerHTML = categoryBreakdown(summary.transactions, Analytics.colourSlots());
        document.getElementById("accountsList").innerHTML = accountBreakdown(summary.transactions);
        renderInvestments();
        renderCalendar();
        renderTopExpenses();
        renderInsights();
        Charts.whenVisible("analysis", () => {
            drawSpending();
            drawCategoryDonut("categoryChart", "donutLabel", "donutValue", Analytics.foldCategories(summary.transactions));
            drawWeekdays();
            drawMonths();
        });
    }

    function renderMetrics() {
        const { transactions, income, expenses, savings, days, budget, label } = summary;
        const deposits = transactions.filter(item => flowOf(item) === "income").length;
        setText("analysis-period", label);
        setText("analysis-tx-count", plural(transactions.length, "transaction"));
        setText("analysis-expense", formatCurrency(expenses));
        setText("analysis-daily-avg", `${formatCurrency(Math.round(expenses / days))} a day`);
        setText("analysis-income", formatCurrency(income));
        setText("analysis-income-count", plural(deposits, "deposit"));
        setText("analysis-net-savings", formatSigned(savings));

        const badge = document.getElementById("analysis-savings-rate");
        badge.className = `status-badge ${savings < 0 ? "deficit" : "surplus"}`;
        badge.textContent = income > 0
            ? `${percentOf(Math.abs(savings), income)}% ${savings < 0 ? "deficit" : "saved"}`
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
        const average = active.length ? summary.expenses / active.length : 0;

        setText("modeBtnBar", monthly ? "Monthly" : "Daily");
        setText("stripPeakLabel", `Peak ${unit}`);
        setText("stripAvgLabel", `Avg per active ${unit}`);
        setText("stripActiveLabel", `Active ${unit}s`);
        setText("stripPeak", peak.value ? formatCurrency(Math.round(peak.value)) : "–");
        setText("stripAvg", average ? formatCurrency(Math.round(average)) : "–");
        setText("stripActive", String(active.length));

        if (cumulative) return drawRunningTotal(points.map(point => point.label), points);
        setText("spendingChartSubtitle", `Spending per ${unit} by category`);
        drawStackedSpending("spendingChart", "spendingLegend", { points, groups: Analytics.foldCategories(summary.transactions), average });
    }

    function drawRunningTotal(labels, points) {
        const colors = Charts.theme();
        const isMonth = summary.timeframe === "month";
        const { budget } = AppState.settings;
        let running = 0;
        const current = points.map(point => (running += point.value));
        const previous = Analytics.previousRunningTotal(summary);
        const before = previous?.at(-1);
        const span = isMonth ? "last month" : `the ${summary.days} days before`;
        const datasets = [{ label: isMonth ? "This month" : "This period", color: colors.spending, line: true, area: true, data: current }];
        if (previous) datasets.push({ label: isMonth ? "Last month" : "Period before", color: colors.muted, line: true, data: previous });

        const difference = Math.round(Math.abs(running - before));
        setText("spendingChartSubtitle", !before || !difference
            ? "Running total for the period"
            : `${formatCurrency(difference)} ${running > before ? "more" : "less"} than ${span}`);
        // The budget is left out while it is far away, because it would flatten the lines.
        const reference = isMonth && budget < 1.6 * Math.max(running, before || 0) ? budget : 0;
        document.getElementById("spendingLegend").innerHTML = chartLegend(datasets, reference && `Budget ${formatCurrency(budget)}`);
        Charts.series("spendingChart", { labels, datasets, reference });
    }

    function drawMonths() {
        const months = Analytics.months();
        const colors = Charts.theme();
        Charts.series("monthsChart", {
            labels: months.map(month => month.label),
            datasets: [
                { label: "Income", color: colors.income, data: months.map(month => month.income) },
                { label: "Spending", color: colors.spending, data: months.map(month => month.expenses) },
                { label: "Invested", color: colors.highlight, data: months.map(month => Math.max(0, month.invested)) }
            ],
            footer: ([item]) => {
                if (!item) return "";
                const kept = months[item.dataIndex].savings;
                return `${kept < 0 ? "Overspent" : "Kept"}: ${formatCurrency(Math.abs(kept))}`;
            }
        });
    }

    const CALENDAR_LEVELS = 4;

    function renderCalendar() {
        const days = Analytics.calendar();
        const highest = Math.max(...days.map(day => day.total));
        const { spending, surface } = Charts.theme();
        // Square root, so that one very expensive day does not wash out all the others.
        const level = total => (total ? Math.max(1, Math.ceil(Math.sqrt(total / highest) * CALENDAR_LEVELS)) : 0);
        const shade = step => mixColours(surface, spending, step / CALENDAR_LEVELS);
        const style = step => (step ? ` style="background:${shade(step)};color:${Charts.inkOn(shade(step))}"` : "");

        document.getElementById("spendingCalendar").innerHTML = ["M", "T", "W", "T", "F", "S", "S"].map(name => `<span aria-hidden="true">${name}</span>`).join("")
            + days.map(({ date, isFuture, total, count }) => `
                <button type="button" class="calendar-day" data-day="${date}" data-total="${total}" data-count="${count}"${isFuture ? " disabled" : style(level(total))}
                    aria-label="${formatDate(date)}: ${formatCurrency(total)}">${Number(date.slice(8))}</button>`).join("");
        document.getElementById("calendarScale").innerHTML = `Less<i></i>${[1, 2, 3, 4].map(step => `<i style="background:${shade(step)}"></i>`).join("")}More`;
        showCalendarDay(document.querySelector(`[data-day="${todayString()}"]`));
    }

    function showCalendarDay(button) {
        const { day, total, count } = button.dataset;
        markActive(document.querySelectorAll(".calendar-day"), item => item === button);
        document.getElementById("calendarDetail").innerHTML = `${formatDate(day, "short")}: <strong>${formatCurrency(Number(total))}</strong>`
            + (Number(count) ? ` · ${plural(Number(count), "payment")}` : "");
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
            datasets: [{
                label: "Spent", color: colors.highlight, data: days.map(day => day.total),
                colors: days.map(day => (day === busiest ? colors.spending : colors.highlight))
            }],
            showCaps: true
        });
    }

    function renderInvestments() {
        const groups = Analytics.investments(summary.transactions);
        document.getElementById("investedCard").hidden = !groups.length;
        setText("investedTotal", formatCurrency(summary.invested));
        document.getElementById("investedList").innerHTML = groups.map(([name, amount]) => `
            <div class="invested-row"><span>${escapeHTML(name)}</span><strong>${formatCurrency(amount)}</strong></div>`).join("");
    }

    function renderTopExpenses() {
        const top = summary.transactions.filter(item => flowOf(item) === "expense").sort((a, b) => b.amount - a.amount).slice(0, 4);
        document.getElementById("topTransactions").innerHTML = top.map(item => transactionRow(item)).join("")
            || NOTHING_SPENT;
    }

    function insights() {
        const { income, expenses, invested, savings, budget, days, timeframe, transactions } = summary;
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
            list.push(savings >= 0
                ? ["wallet", "income", `You kept <strong>${percentOf(savings, income)}%</strong> of what you earned.`]
                : ["wallet", "expense", `You spent <strong>${formatCurrency(-savings)}</strong> more than you earned.`]);
        }
        if (income > 0 && invested > 0) list.push(["trend", "savings", `You invested <strong>${percentOf(invested, income)}%</strong> of what you earned.`]);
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
        document.getElementById("spendingCalendar").addEventListener("click", event => {
            const day = event.target.closest(".calendar-day");
            if (day) showCalendarDay(day);
        });
        const modes = document.querySelectorAll("[data-mode]");
        modes.forEach(button => button.addEventListener("click", () => {
            AppState.analytics.chartMode = button.dataset.mode;
            markActive(modes, item => item === button);
            Charts.whenVisible("analysis", drawSpending);
        }));
    }

    return { init, render };
})();
