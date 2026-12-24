/* Page switching. Only the visible page is ever drawn; the others are marked stale and drawn when opened. */

const Router = (() => {
    const pages = {
        home: () => HomePage.render(),
        transactions: () => TransactionsPage.render(),
        analysis: () => AnalyticsPage.render(),
        settings: () => SettingsPage.render(),
        trips: () => TripsPage.render(),
        trip: () => TripPage.render()
    };
    const PARENTS = { trip: "trips" }; // where back leads; every other page returns home
    const stale = new Set(Object.keys(pages));
    let renderedOn = todayString();

    function renderCurrent() {
        if (!stale.delete(AppState.currentPage)) return;
        pages[AppState.currentPage]();
    }

    /** Call after any data change. */
    function refresh() {
        Object.keys(pages).forEach(page => stale.add(page));
        renderCurrent();
    }

    function show(page) {
        AppState.currentPage = page;
        document.body.dataset.page = page;
        document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === `${page}-page`));
        markActive(document.querySelectorAll(".nav-item"), item => item.dataset.page === page || (page.startsWith("trip") && item.dataset.page === "home"));
        renderCurrent();
        document.getElementById("page-container").scrollTop = 0;
        window.scrollTo(0, 0);
    }

    /** Android back: close a sheet, then go up a page, then let Android leave the app. */
    function handleBack() {
        if (Modal.closeTop()) return true;
        if (AppState.currentPage === "home") return false;
        show(PARENTS[AppState.currentPage] || "home");
        return true;
    }

    function init() {
        document.querySelectorAll("[data-page]").forEach(item => {
            if (item !== document.body) item.addEventListener("click", () => show(item.dataset.page));
        });
        // "Today" and "this month" go out of date when the app is left open overnight.
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState !== "visible" || renderedOn === todayString()) return;
            renderedOn = todayString();
            refresh();
        });
    }

    return { init, show, refresh, handleBack, markStale: page => stale.add(page) };
})();
