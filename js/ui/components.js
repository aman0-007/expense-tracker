/* Markup shared by more than one page. Everything that came from the user is escaped here. */

function setText(id, text) {
    document.getElementById(id).textContent = text;
}

function icon(name) {
    return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function emptyState(iconName, title, hint) {
    return `<div class="empty-state">${icon(iconName)}<strong>${title}</strong><span>${hint}</span></div>`;
}

/** @param showDate false where the row already sits under a date heading */
function transactionRow(item, { showDate = true } = {}) {
    const flow = flowOf(item);
    const sign = flow === "transfer" ? "" : item.type === "income" ? "+" : "−";
    const meta = [flow === "transfer" ? "Own transfer" : item.category, showDate && formatDate(item.date, "short"), item.time].filter(Boolean).join(" · ");
    const badge = item.account
        ? `<span class="tx-account-badge">${getBankIcon(item.account)}<span>${escapeHTML(item.account)}</span></span>`
        : "";
    return `
        <button type="button" class="transaction-item" data-transaction-id="${escapeHTML(item.id)}">
            <span class="transaction-icon">${flow === "transfer" ? icon("transfer") : getCategoryIcon(item.category)}</span>
            <span class="transaction-info">
                <span class="transaction-title-row">
                    <strong class="transaction-merchant">${escapeHTML(item.merchant)}</strong>
                    <span class="transaction-amount ${flow}">${sign}${formatCurrency(item.amount)}</span>
                </span>
                <span class="transaction-meta-row">
                    <span class="tx-meta-text">${escapeHTML(meta)}</span>
                    ${badge}
                </span>
            </span>
        </button>`;
}

/** Marks one button of a group as chosen, both visually and for screen readers. */
function markActive(buttons, isActive) {
    for (const button of buttons) {
        const active = isActive(button);
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    }
}
