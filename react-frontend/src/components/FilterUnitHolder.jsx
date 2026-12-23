import FilterUnit from "./FilterUnit";

export default function FilterUnitHolder({ unitlist = [], selectedValues = [], onToggle, }) {
    return (
        <div className="filter-unit-holder">
        {unitlist.map((unit) => (
            <FilterUnit
                key={unit}
                unitvalue={unit}
                isSelected={selectedValues.includes(unit)}
                onToggle={onToggle}
            />
        ))}
        </div>
    );
}