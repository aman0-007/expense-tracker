/* Start-up. Load order is set in index.html: core, data, services, ui, then this file. */

async function seedSamplesOnFirstVisit(storedSettings) {
    if (storedSettings.seeded) return;
    if (!Native.isAvailable && !AppState.transactions.length) await Transactions.save(generateSampleTransactions());
    await Database.setSetting("seeded", true);
}

async function startApp() {
    [Modal, Router, TransactionsPage, TransactionDetails, TransactionForm, TripPage, TripForm, AnalyticsPage, SettingsPage].forEach(part => part.init());
    document.addEventListener("click", event => {
        if (event.target.closest("button")) Native.haptic();
    }, { passive: true });

    try {
        const storedSettings = await Settings.load();
        await Categories.load();
        await Transactions.load();
        await Transactions.linkTransfers();
        await seedSamplesOnFirstVisit(storedSettings);
    } catch (error) {
        console.error("Start-up failed:", error);
        showToast("Could not open your data. Please restart the app.");
        return; // tracking stays off: nothing may be written over data that failed to load
    }

    Router.show("home");
    Tracking.start();
}

// Scripts are deferred, so the page is already parsed.
startApp();
