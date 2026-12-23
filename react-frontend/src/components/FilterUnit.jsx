export default function FilterUnit({ unitvalue, isSelected = false, onToggle }) {
    return (
        <button type="button" className={`filter-unit ${isSelected ? "active" : ""}`}
        data-value={unitvalue} aria-pressed={isSelected} onClick={() => onToggle?.(unitvalue)} >
            <span className="filter-unit-label">{unitvalue}</span>
            {isSelected && (
                <span className="filter-remove-icon" aria-hidden="true">
                &times;
                </span>
            )}
        </button>
    );
}