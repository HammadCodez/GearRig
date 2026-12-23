// Due dates and event dates are whole days stored in UTC. Reading them in UTC keeps
// 30 December as 30 December in Pakistan (UTC+5).
export function formatDay(value) {
    if (!value) return "Not set";
    return new Date(value).toLocaleDateString("en-GB", {
        day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
    });
}

// Moments such as "handed over at" are shown in the reader's own time zone
export function formatMoment(value) {
    if (!value) return "Not set";
    return new Date(value).toLocaleString("en-GB", {
        day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });
}

const STATUS_LABELS = {
    PENDING: "Pending",
    APPROVED: "Approved",
    CONFIRMED: "Handed over",
    PARTIALLY_RETURNED: "Partly returned",
    RETURNED: "Closed",
    CANCELLED: "Cancelled",
    REJECTED: "Rejected",
};

export function statusLabel(status) {
    return STATUS_LABELS[status] ?? status;
}

export function sentenceCase(value = "") {
    const text = value.toLowerCase().replaceAll("_", " ");
    return text.charAt(0).toUpperCase() + text.slice(1);
}

export function personName(person) {
    return person?.name || person?.email || "Unknown";
}
