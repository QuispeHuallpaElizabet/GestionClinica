import SelectField from './SelectField';

function FilterSelect({
    id,
    value,
    options,
    onChange,
    placeholder = 'Todos'
}) {
    return (
        <SelectField
            id={id}
            value={value}
            options={options}
            onChange={onChange}
            placeholder={placeholder}
        />
    );
}

export default FilterSelect;