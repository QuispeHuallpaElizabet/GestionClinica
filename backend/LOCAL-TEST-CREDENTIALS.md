# Credenciales locales de prueba

Estas cuentas se crean únicamente al iniciar el backend con el perfil `local`.
No utilizar estas credenciales en producción ni en servicios compartidos.

| Rol | Correo | Contraseña | Cambio obligatorio |
|---|---|---|---|
| Administrador | `admin@novasalud.com` | La definida en `novasalud.bootstrap-admin.password` | No |
| Médico | `elena.vargas@novasalud.test` | `NOVASALUD10` | Sí |
| Médico | `marco.quispe@novasalud.test` | `NOVASALUD10` | Sí |
| Médico | `lucia.paredes@novasalud.test` | `NOVASALUD10` | Sí |
| Recepcionista | `paola.mendoza@novasalud.test` | `NOVASALUD10` | Sí |
| Paciente | `nadia.rojas@novasalud.test` | `PacienteTest1!` | No |
| Paciente | `diego.salas@novasalud.test` | `PacienteTest2!` | No |

Las contraseñas se configuran en `src/main/resources/application-local.properties`
y se almacenan en la base de datos mediante BCrypt. El administrador inicial
conserva sus credenciales configuradas mediante `novasalud.bootstrap-admin.*`.

Los médicos comparten la especialidad local **Medicina General (Pruebas)** y la
sede **Sede de Pruebas NovaSalud**. Sus horarios son lunes, miércoles y viernes,
respectivamente, de 09:00 a 17:00.
