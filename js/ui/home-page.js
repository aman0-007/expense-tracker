const HomePage = {
    render() {
        const month = getMonthTransactions();
        const { income, expenses, balance } = getTotals(month);
        const { budget } = AppState.settings;
        const used = percentOf(expenses, budget);

        setText("current-month", DATE_FORMATS.month.format(new Date()));
        setText("total-balance", formatCurrency(balance));
        setText("total-income", formatCurrency(income));
        setText("total-expenses", formatCurrency(expenses));
        setText("budget-spent", formatCurrency(expenses));
        setText("budget-total", formatCurrency(budget));
        setText("budget-percent", `${used}% used`);
        setText("budget-remaining", expenses > budget
            ? `${formatCurrency(expenses - budget)} over budget`
            : `${formatCurrency(budget - expenses)} remaining`);

        const bar = document.getElementById("budget-progress");
        bar.style.width = `${Math.min(100, used)}%`;
        bar.classList.toggle("over", expenses > budget);

        const recent = AppState.transactions.slice(0, 5);
        document.getElementById("recent-transactions").innerHTML = recent.length
            ? recent.map(item => transactionRow(item)).join("")
            : emptyState("card", "No transactions yet", "Add your first transaction.");

        this.renderCategories(month, expenses);
    },

    renderCategories(transactions, totalExpenses) {
        const top = groupExpenses(transactions, item => item.category).slice(0, 5);
        document.getElementById("home-categories").innerHTML = top.length
            ? top.map(([category, { total }]) => {
                const share = percentOf(total, totalExpenses);
                return `
                    <div class="category-row">
                        <div class="category-icon">${getCategoryIcon(category)}</div>
                        <div class="category-info">
                            <strong>${escapeHTML(category)}</strong>
                            <span>${share}% of spending</span>
                            <div class="category-progress"><span style="width:${share}%"></span></div>
                        </div>
                        <div class="category-amount">${formatCurrency(total)}</div>
                    </div>`;
            }).join("")
            : emptyState("chart", "No spending yet", "Your category breakdown will appear here.");
    }
};
