import TextField from '../TextField';

// Campos de datos personales comunes a médicos, recepcionistas y usuarios.
function DatosPersonalesCampos({ prefijo, valores, onChange, disabled }) {
    return (
        <>
            <TextField
                id={`${prefijo}-nombres`}
                name="nombres"
                label="Nombres *"
                value={valores.nombres}
                onChange={onChange}
                placeholder="Nombres"
                disabled={disabled}
            />

            <TextField
                id={`${prefijo}-apellidos`}
                name="apellidos"
                label="Apellidos *"
                value={valores.apellidos}
                onChange={onChange}
                placeholder="Apellidos"
                disabled={disabled}
            />

            <TextField
                id={`${prefijo}-dni`}
                name="dni"
                label="DNI *"
                value={valores.dni}
                onChange={onChange}
                placeholder="8 dígitos"
                disabled={disabled}
            />

            <TextField
                id={`${prefijo}-telefono`}
                name="telefono"
                label="Teléfono *"
                value={valores.telefono}
                onChange={onChange}
                placeholder="9 dígitos"
                disabled={disabled}
            />

            <TextField
                id={`${prefijo}-correo`}
                name="correo"
                type="email"
                label="Correo *"
                value={valores.correo}
                onChange={onChange}
                placeholder="correo@novasalud.pe"
                disabled={disabled}
            />

            <TextField
                id={`${prefijo}-fechaNacimiento`}
                name="fechaNacimiento"
                type="date"
                label="Fecha de nacimiento *"
                value={valores.fechaNacimiento}
                onChange={onChange}
                disabled={disabled}
            />
        </>
    );
}

export default DatosPersonalesCampos;
