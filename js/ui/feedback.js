/* Toasts, bottom-sheet modals and the confirmation dialog. */

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(showToast.timeout);
    showToast.timeout = setTimeout(() => toast.classList.remove("show"), 2600);
}

const Modal = {
    open(id) {
        const modal = document.getElementById(id);
        modal.classList.add("active");
        modal.querySelector(".modal").scrollTop = 0;
        document.documentElement.classList.add("modal-open");
    },

    close(id) {
        const modal = document.getElementById(id);
        modal.classList.remove("active");
        modal.dispatchEvent(new Event("modalclosed"));
        document.documentElement.classList.toggle("modal-open", Boolean(document.querySelector(".modal-overlay.active")));
    },

    /** @returns whether there was something to close */
    closeTop() {
        const open = [...document.querySelectorAll(".modal-overlay.active")].pop();
        if (open) this.close(open.id);
        return Boolean(open);
    },

    /** One listener covers the close button, the cancel button and the backdrop of every modal. */
    init() {
        document.addEventListener("click", event => {
            const isBackdrop = event.target.classList.contains("modal-overlay");
            if (isBackdrop || event.target.closest("[data-close]")) {
                this.close(event.target.closest(".modal-overlay").id);
            }
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape") this.closeTop();
        });
    }
};

/** Resolves true only when the user presses the confirm button. */
function confirmAction({ title, message, confirmLabel }) {
    const modal = document.getElementById("confirmModal");
    const button = document.getElementById("confirmBtn");
    document.getElementById("confirmTitle").textContent = title;
    document.getElementById("confirmMessage").textContent = message;
    button.textContent = confirmLabel;

    return new Promise(resolve => {
        let confirmed = false;
        button.onclick = () => {
            confirmed = true;
            Modal.close("confirmModal");
        };
        modal.addEventListener("modalclosed", () => resolve(confirmed), { once: true });
        Modal.open("confirmModal");
    });
}
