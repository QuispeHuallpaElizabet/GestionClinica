
import { useState } from 'react';
import TextField from '../components/TextField';
import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import './Login.css';
import { useNavigate, Link } from 'react-router-dom';

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [correo, setCorreo] = useState('');
    const [contrasena, setContrasena] = useState('');

    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');
    const [mensaje, setMensaje] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();

        setCargando(true);
        setError('');
        setMensaje('');

        try {
            
        const respuesta = await login({ correo, contrasena });

        // verificamos si necesita cambiar su contraseña
        if (respuesta.requiereCambioContrasena) {
            navigate('/cambiar-contrasena', { replace: true });
            return;
        }

        // Si no necesita cambiarla, lo enviamos según su rol
        const roles = respuesta.usuario?.roles;

        if (!Array.isArray(roles) || roles.length !== 1) {
            throw new Error('El usuario no tiene un rol válido.');
        }

        const rutasPorRol = {
            ADMINISTRADOR: '/admin',
            MEDICO: '/medico',
            PACIENTE: '/paciente',
            RECEPCIONISTA: '/recepcionista'
        };

        const ruta = rutasPorRol[roles[0]];

        if (!ruta) {
            throw new Error('El usuario no tiene un rol válido.');
        }

        navigate(ruta, { replace: true });

        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    }

    return (
        <div className="login-page">
            <main className="login-card">

                <header className="login-card__header">
                    <h2 className="login-card__title">
                        Iniciar sesión
                    </h2>

                    <p className="login-card__subtitle">
                        Ingresa con tu cuenta para continuar
                    </p>
                </header>

                <form
                    className="login-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <TextField
                        id="correo"
                        label="Correo electrónico"
                        type="email"
                        placeholder="tucorreo@novasalud.com"
                        autoComplete="email"
                        value={correo}
                        onChange={(e) => setCorreo(e.target.value)}
                    />

                    <PasswordInput
                        id="contrasena"
                        label="Contraseña"
                        placeholder="Ingresa tu contraseña"
                        autoComplete="current-password"
                        value={contrasena}
                        onChange={(e) => setContrasena(e.target.value)}
                    />

                    {error && (
                        <p className="login-error" role="alert">
                            {error}
                        </p>
                    )}

                    {mensaje && (
                        <p className="login-success" role="status">
                            {mensaje}
                        </p>
                    )}

                    <Button type="submit">
                        {cargando ? 'Ingresando...' : 'Iniciar sesión'}
                    </Button>

                    <p className="registro-card__login">
                        ¿No tienes una cuenta? <Link to="/registro">Regístrate</Link>
                    </p>

                </form>
                
            </main>
        </div>
    );
}

export default Login;
