
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

import './CambioContrasena.css';

function CambioContrasena() {
    const navigate = useNavigate();
    const { cambiarContrasena } = useAuth();

    const [nuevaContrasena, setNuevaContrasena] = useState('');
    const [confirmarContrasena, setConfirmarContrasena] = useState('');

    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();
        setError('');

        if (!nuevaContrasena || !confirmarContrasena) {
            setError('Completa ambos campos.');
            return;
        }

        if (nuevaContrasena.length < 8 || nuevaContrasena.length > 100) {
            setError('La contraseña debe tener entre 8 y 100 caracteres.');
            return;
        }

        if (nuevaContrasena !== confirmarContrasena) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        setCargando(true);

        try {
            await cambiarContrasena(nuevaContrasena);
            navigate('/login', { replace: true });
        } catch (error) {
            setError(error.message);
        } finally {
            setCargando(false);
        }
    }

    return (
        <div className="cambio-password-page">
            <main className="cambio-password-card">

                <header className="cambio-password-header">
                    <h1 className="cambio-password-title">
                        Cambiar contraseña
                    </h1>

                    <p className="cambio-password-subtitle">
                        Por seguridad, debes establecer una nueva contraseña
                        antes de continuar.
                    </p>
                </header>

                <form
                    className="cambio-password-form"
                    onSubmit={handleSubmit}
                    noValidate
                >
                    <PasswordInput
                        id="nuevaContrasena"
                        label="Nueva contraseña"
                        placeholder="Ingresa tu nueva contraseña"
                        autoComplete="new-password"
                        value={nuevaContrasena}
                        onChange={(e) => setNuevaContrasena(e.target.value)}
                    />

                    <PasswordInput
                        id="confirmarContrasena"
                        label="Confirmar contraseña"
                        placeholder="Repite tu nueva contraseña"
                        autoComplete="new-password"
                        value={confirmarContrasena}
                        onChange={(e) => setConfirmarContrasena(e.target.value)}
                    />

                    <p className="cambio-password-hint">
                        Utiliza entre 8 y 100 caracteres.
                    </p>

                    {error && (
                        <p className="cambio-password-error" role="alert">
                            {error}
                        </p>
                    )}

                    <Button type="submit" disabled={cargando}>
                        {cargando ? 'Actualizando...' : 'Guardar contraseña'}
                    </Button>
                </form>

            </main>
        </div>
    );
}

export default CambioContrasena;
