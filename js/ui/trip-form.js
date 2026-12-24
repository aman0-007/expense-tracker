/* The sheet for starting a trip or changing its details. */

const TripForm = (() => {
    const field = name => document.getElementById(`trip${name}Input`);
    let editing = null;

    function open(trip = null) {
        editing = trip;
        setText("tripModalTitle", trip ? "Edit trip" : "Start a trip");
        setText("saveTripBtn", trip ? "Save changes" : "Start trip");
        field("Name").value = trip?.name ?? "";
        field("From").value = trip?.from ?? todayString();
        field("To").value = trip?.to ?? "";
        field("Budget").value = trip?.budget || "";
        Modal.open("tripModal");
    }

    async function submit(event) {
        event.preventDefault();
        const trip = {
            ...editing,
            id: editing?.id || generateId("trip"),
            name: field("Name").value.trim(),
            from: field("From").value,
            to: field("To").value,
            budget: Number(field("Budget").value) || 0,
            endedByHand: Boolean(editing?.endedByHand) && editing.to === field("To").value
        };
        if (!trip.name) return showToast("Give your trip a name");
        if (!isValidDateString(trip.from)) return showToast("Choose a start date");
        if (trip.to && trip.to < trip.from) return showToast("The end date is before the start date");
        const clash = Trips.overlapping(trip);
        if (clash) return showToast(clash.to
            ? `These dates overlap with ${clash.name} (${formatPeriod(clash)})`
            : `${clash.name} has no end date yet. End it first.`);
        try {
            await Trips.save(trip);
            Modal.close("tripModal");
            TripPage.open(trip.id);
            const started = Trips.status(trip) === "current" ? `${trip.name} started. New spends are added to it.` : `${trip.name} saved`;
            showToast(editing ? "Trip updated" : started);
        } catch (error) {
            console.error("Saving the trip failed:", error);
            showToast("Could not save. Please try again.");
        }
    }

    function init() {
        document.getElementById("tripForm").addEventListener("submit", submit);
        document.addEventListener("click", event => {
            if (event.target.closest("[data-start-trip]")) open();
        });
    }

    return { init, open };
})();
