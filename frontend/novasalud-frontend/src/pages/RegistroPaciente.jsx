import { useState } from 'react';
import { Link } from 'react-router-dom';

import TextField from '../components/TextField';
import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';
import { registrarPaciente } from '../services/authService';

import './RegistroPaciente.css';

const datosIniciales = {
    nombres: '',
    apellidos: '',
    dni: '',
    telefono: '',
    correo: '',
    fechaNacimiento: '',
    contrasena: '',
    confirmarContrasena: ''
};

function RegistroPaciente() {
    const [datos, setDatos] = useState(datosIniciales);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');
    const [cargando, setCargando] = useState(false);

    function handleChange(e) {
        const { name, value } = e.target;

        setDatos({
            ...datos,
            [name]: value
        });
    }

    async function handleSubmit(e) {
        e.preventDefault();

        setError('');
        setMensaje('');

        if (Object.values(datos).some(valor => !valor.trim())) {
            setError('Completa todos los campos.');
            return;
        }

        if (datos.contrasena.length < 8 || datos.contrasena.length > 100) {
            setError('La contraseña debe tener entre 8 y 100 caracteres.');
            return;
        }

        if (datos.contrasena !== datos.confirmarContrasena) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        const solicitud = {
            datosPersonales: {
                nombres: datos.nombres.trim(),
                apellidos: datos.apellidos.trim(),
                dni: datos.dni.trim(),
                telefono: datos.telefono.trim(),
                correo: datos.correo.trim(),
                fechaNacimiento: datos.fechaNacimiento
            },
            contrasena: datos.contrasena
        };

        try {
            setCargando(true);

            const respuesta = await registrarPaciente(solicitud);

            setMensaje(
                respuesta.mensaje || 'Tu cuenta se registró correctamente.'
            );

            setDatos(datosIniciales);

        } catch (err) {
            setError(err.message || 'No se pudo completar el registro.');
        } finally {
            setCargando(false);
        }
    }

    return (
        <main className="registro-page">
            <section className="registro-card">
                <header className="registro-card__header">
                    <h1 className="registro-card__title">
                        Crear cuenta
                    </h1>

                    <p className="registro-card__subtitle">
                        Regístrate en NovaSalud para gestionar tus citas médicas.
                    </p>
                </header>

                <form className="registro-form" onSubmit={handleSubmit}>
                    <div className="registro-form__section">

                        <TextField
                            id="nombres"
                            label="Nombres"
                            name="nombres"
                            value={datos.nombres}
                            onChange={handleChange}
                            placeholder="Ingresa tus nombres"
                        />

                        <TextField
                            id="apellidos"
                            label="Apellidos"
                            name="apellidos"
                            value={datos.apellidos}
                            onChange={handleChange}
                            placeholder="Ingresa tus apellidos"
                        />

                        <TextField
                            id="dni"
                            label="DNI"
                            name="dni"
                            value={datos.dni}
                            onChange={handleChange}
                            placeholder="8 dígitos"
                        />

                        <TextField
                            id="telefono"
                            label="Teléfono"
                            name="telefono"
                            type="tel"
                            value={datos.telefono}
                            onChange={handleChange}
                            placeholder="9 dígitos"
                        />

                        <TextField
                            id="correo"
                            label="Correo electrónico"
                            name="correo"
                            type="email"
                            value={datos.correo}
                            onChange={handleChange}
                            placeholder="ejemplo@correo.com"
                        />

                        <TextField
                            id="fechaNacimiento"
                            label="Fecha de nacimiento"
                            name="fechaNacimiento"
                            type="date"
                            value={datos.fechaNacimiento}
                            onChange={handleChange}
                        />
                    </div>

                    <div className="registro-form__section">

                        <PasswordInput
                            id="contrasena"
                            name="contrasena"
                            label="Contraseña"
                            value={datos.contrasena}
                            onChange={handleChange}
                            placeholder="Mínimo 8 caracteres"
                            autoComplete="new-password"
                        />

                        <PasswordInput
                            id="confirmarContrasena"
                            name="confirmarContrasena"
                            label="Confirmar contraseña"
                            value={datos.confirmarContrasena}
                            onChange={handleChange}
                            placeholder="Repite tu contraseña"
                            autoComplete="new-password"
                        />
                    </div>

                    {error && (
                        <p className="registro-error" role="alert">
                            {error}
                        </p>
                    )}

                    {mensaje && (
                        <div className="registro-success" role="status">
                            <p>{mensaje}</p>
                        </div>
                    )}

                    {!mensaje && (
                        <Button
                            type="submit"
                            disabled={cargando}
                        >
                            {cargando ? 'Registrando...' : 'Crear cuenta'}
                        </Button>
                    )}
                </form>

                <p className="registro-card__login">
                    ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
                </p>
            </section>
        </main>
    );
}

export default RegistroPaciente;