import { statusLabel } from "../utils/format.js";

export default function StatusPill({ status }) {
    return <span className={`status-pill status-${status.toLowerCase()}`}>{statusLabel(status)}</span>;
}
