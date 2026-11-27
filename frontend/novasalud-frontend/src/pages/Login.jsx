import { useState } from 'react';
import TextField from '../components/TextField';
import PasswordInput from '../components/PasswordInput';
import Button from '../components/Button';
import './Login.css';

function Login() {
    const [correo, setCorreo] = useState('');
    const [contrasena, setContrasena] = useState('');

    function handleSubmit(event) {
        event.preventDefault();
        // TODO: conectar con AuthService
        console.info('[NovaSalud] Login (UI only):', { correo, contrasena });
    }

    return (
        <div className="login-page">
            <main className="login-card">
                
                <header className="login-card__header">
                    <h2 className="login-card__title">Iniciar sesión</h2>
                    <p className="login-card__subtitle">
                        Ingresa con tu cuenta para continuar
                    </p>
                </header>

                <form className="login-form" onSubmit={handleSubmit} noValidate>
                    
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

                    <Button type="submit">
                        Iniciar sesión
                    </Button>

                </form>
            </main>
        </div>
    );
}

export default Login;