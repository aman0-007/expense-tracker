const SettingsPage = (() => {
    const smsToggle = () => document.getElementById("smsTrackingToggle");
    const notificationToggle = () => document.getElementById("notifTrackingToggle");

    function render() {
        const { appearance, currency, budget } = AppState.settings;
        setText("appearanceValue", appearance === "dark" ? "Dark mode" : "Light mode");
        setText("settingsCurrencyIcon", currency);
        setText("settingsCurrencyValue", `${CURRENCIES[currency].name} (${currency})`);
        setText("settingsBudgetValue", formatCurrency(budget));
        renderTracking();
    }

    function renderTracking() {
        document.getElementById("tracking-section").classList.toggle("unavailable", !Native.isAvailable);
        for (const element of [smsToggle(), notificationToggle(), document.getElementById("syncSmsInboxBtn")]) {
            element.disabled = !Native.isAvailable;
        }
        if (!Native.isAvailable) {
            setText("smsStatus", "Available in the Android app");
            setText("notifStatus", "Available in the Android app");
            return;
        }
        document.getElementById("trackingHint").hidden = Native.hasSmsPermission() && Native.hasNotificationAccess();
        smsToggle().checked = Tracking.isSmsActive();
        notificationToggle().checked = Tracking.isNotificationActive();
        setText("smsStatus", Tracking.isSmsActive() ? "On: bank messages are added automatically" : "Off");
        setText("notifStatus", Tracking.isNotificationActive()
            ? "On: payment app alerts are added automatically"
            : Native.hasNotificationAccess() ? "Off" : "Needs notification access");
    }

    async function toggleSms(event) {
        const wanted = event.target.checked;
        const running = await Tracking.setSmsEnabled(wanted);
        if (wanted && !running) showToast("Allow SMS access in the phone's app settings");
        else showToast(running ? "SMS tracking is on" : "SMS tracking is off");
        renderTracking();
    }

    function toggleNotifications(event) {
        const wanted = event.target.checked;
        Tracking.setNotificationsEnabled(wanted);
        if (wanted && !Native.hasNotificationAccess()) {
            showToast("Turn on Expense Tracker in the list");
            Native.openNotificationSettings();
        } else {
            showToast(wanted ? "Notification tracking is on" : "Notification tracking is off");
        }
        renderTracking();
    }

    async function syncInbox() {
        if (!Native.hasSmsPermission() && !(await Native.requestSmsPermission())) {
            return showToast("Allow SMS access in the phone's app settings");
        }
        showToast("Reading bank messages…");
        const count = await Tracking.syncInbox({ full: true });
        showToast(count === null ? "Could not read messages" : count ? `${plural(count, "transaction")} added` : "Everything is up to date");
    }

    async function saveBudget() {
        const budget = Number(document.getElementById("budgetInput").value);
        if (!(budget > 0)) return showToast("Enter a valid budget");
        await Settings.setBudget(budget);
        Modal.close("budgetModal");
        showToast("Budget updated");
    }

    function openBudget() {
        document.getElementById("budgetInput").value = AppState.settings.budget;
        document.getElementById("budgetPresets").innerHTML = [15000, 25000, 35000, 50000, 75000]
            .map(value => `<button type="button" class="chip" data-value="${value}">${formatCurrency(value)}</button>`).join("");
        Modal.open("budgetModal");
    }

    function openCurrency() {
        document.getElementById("currencyOptions").innerHTML = Object.entries(CURRENCIES).map(([symbol, { code, name }]) => `
            <button type="button" class="settings-item currency-option ${symbol === AppState.settings.currency ? "selected" : ""}" data-currency="${symbol}">
                <span class="settings-icon">${symbol}</span>
                <span class="settings-text"><strong>${code}</strong><span>${name}</span></span>
            </button>`).join("");
        Modal.open("currencyModal");
    }

    function renderCategories() {
        document.getElementById("categoryManager").innerHTML = AppState.categories.map(category => `
            <div class="category-manage-item">
                <span class="cat-icon">${getCategoryIcon(category.name)}</span>
                <span class="settings-text">
                    <strong>${escapeHTML(category.name)}</strong>
                    <span>${{ income: "Income", expense: "Expense", both: "Income and expense" }[category.type]}</span>
                </span>
                ${category.custom ? `<button type="button" class="cat-delete" data-category-id="${escapeHTML(category.id)}">Delete</button>` : ""}
            </div>`).join("");
    }

    async function addCategory(event) {
        event.preventDefault();
        const input = document.getElementById("newCategoryName");
        const name = input.value.trim();
        if (!name) return showToast("Enter a category name");
        if (Categories.exists(name)) return showToast("That category already exists");
        await Categories.add(name, document.getElementById("newCategoryType").value);
        input.value = "";
        renderCategories();
        showToast("Category added");
    }

    async function exportData() {
        const saved = await Backup.export();
        showToast(saved ? "Backup saved" : "Backup was not saved");
    }

    async function importData(event) {
        const [file] = event.target.files;
        if (!file) return;
        try {
            const backup = Backup.parse(await file.text());
            const confirmed = await confirmAction({
                title: "Import this backup?",
                message: `${plural(backup.transactions.length, "transaction")} will be added. Ones you already have are updated.`
                    + (backup.skipped ? ` ${backup.skipped} unreadable entries will be skipped.` : ""),
                confirmLabel: "Import"
            });
            if (confirmed) {
                await Backup.restore(backup);
                showToast("Backup imported");
            }
        } catch (error) {
            console.error("Import failed:", error);
            showToast("This file is not a valid backup");
        } finally {
            event.target.value = "";
        }
    }

    async function loadSamples() {
        await Transactions.save(generateSampleTransactions());
        showToast("Sample data added");
    }

    async function removeSamples() {
        await Transactions.removeSamples();
        showToast("Sample data removed");
    }

    async function clearAll() {
        const confirmed = await confirmAction({
            title: "Delete all transactions?",
            message: "Every transaction will be erased from this device. This cannot be undone, so export a backup first if you may need them. Your categories and settings stay.",
            confirmLabel: "Delete all"
        });
        if (!confirmed) return;
        await Transactions.clear();
        showToast("All transactions deleted");
    }

    function init() {
        const on = (id, event, handler) => document.getElementById(id).addEventListener(event, handler);

        on("appearanceSetting", "click", () => Settings.setAppearance(AppState.settings.appearance === "dark" ? "light" : "dark"));
        on("currencySetting", "click", openCurrency);
        on("currencyOptions", "click", async event => {
            const option = event.target.closest("[data-currency]");
            if (!option) return;
            await Settings.setCurrency(option.dataset.currency);
            Modal.close("currencyModal");
        });
        on("budgetSetting", "click", openBudget);
        on("budgetBtn", "click", openBudget);
        on("saveBudgetBtn", "click", saveBudget);
        on("budgetPresets", "click", event => {
            const preset = event.target.closest("[data-value]");
            if (preset) document.getElementById("budgetInput").value = preset.dataset.value;
        });
        on("categoriesSetting", "click", () => {
            renderCategories();
            Modal.open("categoriesModal");
        });
        on("categoryManager", "click", async event => {
            const button = event.target.closest("[data-category-id]");
            if (!button) return;
            await Categories.remove(button.dataset.categoryId);
            renderCategories();
        });
        on("newCategoryForm", "submit", addCategory);

        on("smsTrackingToggle", "change", toggleSms);
        on("notifTrackingToggle", "change", toggleNotifications);
        on("syncSmsInboxBtn", "click", () => syncInbox().catch(() => showToast("Could not read messages")));

        on("exportDataBtn", "click", exportData);
        on("importDataBtn", "click", () => document.getElementById("importFile").click());
        on("importFile", "change", importData);
        on("loadSampleDataBtn", "click", loadSamples);
        on("removeSampleDataBtn", "click", removeSamples);
        on("clearDataBtn", "click", clearAll);

        // Coming back from Android's settings screen may have changed a permission.
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") renderTracking();
        });
    }

    return { init, render };
})();
