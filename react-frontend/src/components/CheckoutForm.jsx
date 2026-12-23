import { useState } from "react";
import { Link } from "react-router-dom";
import { dayInput } from "../utils/format.js";

export default function CheckoutForm({ authUser, cartEmpty, handleSubmitCheckout }) {
    const [returnDate, setReturnDate] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState(null);

    async function onSubmitForm(e) {
        e.preventDefault();
        setSubmitting(true);
        setFeedback(null);
        const { ok, data } = await handleSubmitCheckout({ returnDate });
        if (ok) {
            setFeedback({ type: "success", message: `Request ${data.order_number} sent. Staff will review it.` });
            setReturnDate("");
        } else {
            setFeedback({ type: "error", message: data.error });
        }
        setSubmitting(false);
    }

    if (!authUser) {
        return (
            <div className="checkout-wrapper">
                <p>Sign in to request this equipment. Your cart is kept.</p>
                <Link className="btn btn-block" to="/login">Sign in</Link>
            </div>
        );
    }

    return (
        <div className="checkout-wrapper">
            {feedback?.type === "error" && <p className="notice notice--error" role="alert">{feedback.message}</p>}
            <div role="status">
                {feedback?.type === "success" && <p className="notice notice--success">{feedback.message}</p>}
            </div>

            <form className="checkout-form" id="checkout-form" onSubmit={onSubmitForm}>
                <div className="form-group">
                    <label htmlFor="return-date">Return Date</label>
                    <input type="date" id="return-date" required min={dayInput()} max={dayInput(0, 4)}
                        value={returnDate} onChange={(e) => setReturnDate(e.target.value)} />
                </div>

                <button type="submit" className="btn btn-block" disabled={submitting || cartEmpty}>
                    {submitting ? "Sending..." : "Request equipment"}
                </button>
            </form>
        </div>
    );
}
