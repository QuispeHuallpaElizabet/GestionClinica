import './FormField.css';

function FormField({
    id,
    label,
    error,
    hint,
    required = false,
    children
}) {
    return (
        <div className="form-field">
            {label && (
                <label
                    htmlFor={id}
                    className="form-field__label"
                >
                    {label}

                    {required && (
                        <span className="form-field__required">
                            *
                        </span>
                    )}
                </label>
            )}

            {children}

            {error && (
                <span className="form-field__error">
                    {error}
                </span>
            )}

            {!error && hint && (
                <span className="form-field__hint">
                    {hint}
                </span>
            )}
        </div>
    );
}

export default FormField;