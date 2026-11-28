import './SelectField.css';

function SelectField({
    id,
    label,
    value,
    options = [],
    onChange,
    placeholder = 'Seleccionar...',
    disabled = false
}) {
    return (
        <div className="select-field">
            {label && (
                <label
                    className="select-field__label"
                    htmlFor={id}
                >
                    {label}
                </label>
            )}

            <select
                id={id}
                className="select-field__select"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                disabled={disabled}
            >
                <option value="">
                    {placeholder}
                </option>

                {options.map((option) => (
                    <option
                        key={option.value}
                        value={option.value}
                    >
                        {option.label}
                    </option>
                ))}
            </select>
        </div>
    );
}

export default SelectField;