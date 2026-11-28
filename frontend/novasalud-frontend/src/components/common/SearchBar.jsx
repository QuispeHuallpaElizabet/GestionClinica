import './SearchBar.css';

function SearchBar({
    value,
    onChange,
    placeholder = 'Buscar...',
    disabled = false
}) {
    return (
        <div className="search-bar">
            <span className="search-bar__icon" aria-hidden="true">
                ⌕
            </span>

            <input
                type="search"
                className="search-bar__input"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                disabled={disabled}
                aria-label={placeholder}
            />
        </div>
    );
}

export default SearchBar;