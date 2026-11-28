import './FilterPanel.css';

function FilterPanel({ title, children }) {
    return (
        <section className="filter-panel">
            <h2 className="filter-panel__title">{title}</h2>
            <div className="filter-panel__content">{children}</div>
        </section>
    );
}

export default FilterPanel;
