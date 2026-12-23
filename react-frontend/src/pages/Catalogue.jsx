import { useState, useMemo } from 'react';

import Title from '../components/Title.jsx';
import Navbar from '../components/Navbar.jsx'
import SearchBar from '../components/SearchBar.jsx';
import Filter from '../components/Filter.jsx';
import ProductGrid from '../components/ProductGrid.jsx';
import FooterGrid from '../components/FooterGrid.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx';

import { MOCK_IMG_LIST } from '../data/mockImg.jsx';
import { COLOURS } from '../data/colours.jsx';
import { CATEGORIES } from '../data/categories.jsx';

export default function Catalogue({ products, loading, error, cartItems, addToCart, ...shared }) {

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState([]);
    const [selectedColour, setSelectedColour] = useState([]);
   

    function toggleCategory(category) {
        setSelectedCategory((prev) =>
        prev.includes(category)
            ? prev.filter((item) => item !== category)
            : [...prev, category]
        );
    }

    function toggleColour(colour) {
        setSelectedColour((prev) =>
        prev.includes(colour)
            ? prev.filter((item) => item !== colour)
            : [...prev, colour]
        );
    }

    function handleClearFilters() {
        setSearchQuery("");
        setSelectedCategory([]);
        setSelectedColour([]);
    }


    // The usual options, plus any that staff added with new equipment
    const optionsFrom = (base, field) => [...new Set([...base, ...products.flatMap((item) => item[field] ?? [])])];
    const categoryOptions = optionsFrom(CATEGORIES, "categories");
    const colourOptions = optionsFrom(COLOURS, "colours");
    const hasFilters = Boolean(searchQuery) || selectedCategory.length > 0 || selectedColour.length > 0;

    const filteredProducts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        const activeCategories = selectedCategory.map((cat) => cat.toLowerCase());
        const activeColours = selectedColour.map((col) => col.toLowerCase());

        return products.filter((item) => {
            const nameMatch = !q || (item.name ?? "").toLowerCase().includes(q);

            // Categories AND
            const categoryMatch =
                activeCategories.length === 0 || activeCategories.every((cat) =>
                    (item.categories ?? []).some((c) => c.toLowerCase() === cat)
                );

            // Colours OR
            const colourMatch =
                activeColours.length === 0 || activeColours.some((col) =>
                    (item.colours ?? []).some((c) => c.toLowerCase() === col)
                );

            return nameMatch && categoryMatch && colourMatch;
        });
    }, [products, searchQuery, selectedCategory, selectedColour]);

    return(
        <>
        <Title title={'Catalogue'}/>
        <Navbar {...shared}/>

        <main>
        <h1 className="visually-hidden">Equipment catalogue</h1>
        <div className="filter-container">
            <div className={`filter-wrapper ${hasFilters ? "has-active-filters" : ""}`}>
                <SearchBar
                    value={searchQuery}
                    onChange={(e) =>
                        setSearchQuery(typeof e === "string" ? e : e?.target?.value ?? "")
                    }
                />
                {/* category filter */}
                <Filter 
                    label={"Category"} 
                    unitlist={categoryOptions}
                    selectedValues={selectedCategory}
                    onToggle={toggleCategory}
                />

                {/* colourfilter */}
                <Filter 
                    label={"Colour"} 
                    unitlist={colourOptions}
                    selectedValues={selectedColour}
                    onToggle={toggleColour}    
                />
                
                <button type="button" className="clear-filter"
                    onClick={handleClearFilters}>Clear All</button>
            </div>

            <div className="applied-filter">
                {selectedCategory.map((cat) => (
                    <button key={`cat-${cat}`} type="button" className="filter-badge"
                    data-filter-type="Category" data-value={cat} onClick={() => toggleCategory(cat)}>
                        <span>{cat}</span>
                        <span className="tag-close" aria-hidden="true">&times;</span>
                    </button>
                ))}

                {selectedColour.map((col) => (
                    <button key={`col-${col}`} type="button" className="filter-badge"
                    data-filter-type="Colour" data-value={col} onClick={() => toggleColour(col)}>
                        <span>{col}</span>
                        <span className="tag-close" aria-hidden="true">&times;</span>
                    </button>
                ))}
            </div>

        </div>
        
        {loading && 
            <>
            <p className='status-msg' role='status'>Loading Equipment...</p>
            <LoadingSpinner />
            </>
        }

        {error && <p className='notice notice--error page-notice' role='alert'>{error}</p>}
        {!loading && !error && filteredProducts.length === 0 && (
            <p className='status-msg' role='status'>No equipment matches. Try clearing the filters.</p>
        )}
        {!loading && !error && (
            <ProductGrid 
                productList={filteredProducts} 
                srcList={MOCK_IMG_LIST}
                cartItems={cartItems}
                onAddToCart={shared.isStaff ? null : addToCart}
            />
        )}
        </main>

        <FooterGrid hasLocation={false}/>
        </>
    );
}