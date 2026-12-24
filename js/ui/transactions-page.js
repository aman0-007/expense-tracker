/* The full history. Rows are added in batches as the user scrolls, so length does not affect speed. */

const TransactionsPage = (() => {
    const BATCH = 40;
    let items = [];
    let shown = 0;
    let observer;

    const list = () => document.getElementById("all-transactions");

    function appendBatch(count = BATCH) {
        let html = "";
        let previousDate = shown ? items[shown - 1].date : null;
        for (const item of items.slice(shown, shown + count)) {
            if (item.date !== previousDate) html += `<div class="date-heading">${formatDateGroup(item.date)}</div>`;
            previousDate = item.date;
            html += transactionRow(item, { showDate: false });
        }
        list().insertAdjacentHTML("beforeend", html);
        shown = Math.min(items.length, shown + count);
        document.getElementById("list-end").hidden = shown >= items.length;
    }

    /** Keeps as many rows as were already loaded, so an edit does not throw the user back to the top. */
    function render({ reset = false } = {}) {
        const count = reset ? BATCH : Math.max(BATCH, shown);
        items = getFilteredTransactions();
        shown = 0;
        list().innerHTML = "";
        setText("transactions-summary", items.length ? summary() : "");
        if (items.length) appendBatch(count);
        else {
            list().innerHTML = emptyState("search", "No transactions found", "Try changing your filters or search.");
            document.getElementById("list-end").hidden = true;
        }
    }

    function summary() {
        const { income, expenses, invested } = getTotals(items);
        return [
            plural(items.length, "transaction"),
            expenses && `${formatCurrency(expenses)} spent`,
            income && `${formatCurrency(income)} received`,
            invested && `${formatCurrency(invested)} invested`
        ].filter(Boolean).join(" · ");
    }

    function bindFilter(attribute, name) {
        const buttons = document.querySelectorAll(`[data-${attribute}]`);
        buttons.forEach(button => button.addEventListener("click", () => {
            AppState.filters[name] = button.getAttribute(`data-${attribute}`);
            markActive(buttons, item => item === button);
            render({ reset: true });
        }));
    }

    function init() {
        bindFilter("filter", "type");
        bindFilter("date-filter", "period");
        document.getElementById("transactionSearch").addEventListener("input", debounce(event => {
            AppState.filters.query = event.target.value.trim();
            render({ reset: true });
        }, 150));

        observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting) && shown < items.length) {
                appendBatch();
                // Re-observe: if the end is still on screen, load the next batch too.
                observer.unobserve(entries[0].target);
                observer.observe(entries[0].target);
            }
        }, { rootMargin: "600px" });
        observer.observe(document.getElementById("list-end"));
    }

    return { init, render };
})();
