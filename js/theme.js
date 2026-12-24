/* Loaded in <head> so a dark-theme user never sees a white flash. */
document.documentElement.dataset.theme = localStorage.getItem("theme") === "dark" ? "dark" : "light";
