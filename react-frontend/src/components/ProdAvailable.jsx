export default function ProdAvailable({ stock = 0 }) {
    const isAvailable = stock > 0;

    return (
        <div className= {`prod-status ${isAvailable ? "status-available" : "status-unavailable"}`}>
            <span className="status-dot"></span>
            <span className="status-text">
                {isAvailable ? `${stock} in stock` : "Out of stock"}
            </span>
        </div>
    );
}