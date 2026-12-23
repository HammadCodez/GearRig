import FilterUnitHolder from "./FilterUnitHolder";

export default function Filter({ label, unitlist = [], selectedValues = [], onToggle }) {
    return (
        <div className="component-filter" data-filter-type={label}>
            <button type="button" className="filter-label" aria-label={`Show ${label.toLowerCase()} filters`}>{label}</button>
            <FilterUnitHolder
                unitlist={unitlist}
                selectedValues={selectedValues}
                onToggle={onToggle}
            />
        </div>
    );
}