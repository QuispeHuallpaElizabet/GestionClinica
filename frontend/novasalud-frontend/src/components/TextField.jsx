import './TextField.css';

function TextField({
    id,
    label,
    name,
    type = 'text',
    value,
    onChange,
    placeholder = '',
    autoComplete = 'off',
    disabled = false,
}) {
    return (
        <div className="text-field">
            {label && (
                <label className="text-field__label" htmlFor={id}>
                    {label}
                </label>
            )}

            <input
                id={id}
                name={name}
                type={type}
                className="text-field__input"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                autoComplete={autoComplete}
                disabled={disabled}
            />
        </div>
    );
}

export default TextField;
