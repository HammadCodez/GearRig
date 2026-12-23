export default function SearchBar({ value = "", onChange }) {
    return(
        <>
        <div className="search-bar">
            <input type="search" name="search-input" aria-label="Search equipment by name" placeholder="Product I'm looking for..." 
                value={value} onChange={onChange} />
        </div>
        </>
    );
}