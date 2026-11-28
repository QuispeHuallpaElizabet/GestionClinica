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
    multiline = false,
    rows = 3,          
}) {
    const InputElement = multiline ? 'textarea' : 'input';

    return (
        <div className="text-field">
            {label && (
                <label className="text-field__label" htmlFor={id}>
                    {label}
                </label>
            )}

            <InputElement
                id={id}
                name={name}
                type={multiline ? undefined : type}
                className="text-field__input"
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                autoComplete={autoComplete}
                disabled={disabled}
                rows={multiline ? rows : undefined}
                style={multiline ? { resize: 'vertical', fontFamily: 'inherit' } : {}}
            />
        </div>
    );
}

export default TextField;