export default function ProdInfo({ name, desc, categories = [], colours = [] }) {
    return (
        <div className="prod-info">
            <h2 className="prod-name">{name}</h2>
            <p className="prod-desc">{desc}</p>
            
            <div className="prod-badges">
                {categories.map((cat) => (
                    <span key={`cat-${cat}`} className="badge badge-cat">{cat}</span>
                ))}                
                {colours.map((col) => (
                    <span key={`col-${col}`} className="badge badge-color">{col}</span>
                ))}
            </div>
        </div>
    );
}