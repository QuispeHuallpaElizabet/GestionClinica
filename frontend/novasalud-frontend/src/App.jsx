
import { AuthProvider } from './context/AuthContext';
import { Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute';
import CambioContrasena from './pages/CambioContrasena';
import AdminDashboard from './pages/admin/AdminDashboard';
import Usuarios from './pages/admin/Usuarios';
import Sedes from './pages/admin/Sedes';
import Especialidades from './pages/admin/Especialidades';
import Horarios from './pages/admin/Horarios';
import MedicoDashboard from './pages/medico/MedicoDashboard';
import PacienteDashboard from './pages/paciente/PacienteDashboard';
import ReservaCita from './pages/paciente/ReservaCita';
import MisCitas from './pages/paciente/MisCitas';
import RecepcionistaDashboard from './pages/recepcionista/RecepcionistaDashboard';
import RegistroPaciente from './pages/RegistroPaciente';
import Pacientes from './pages/recepcionista/Pacientes';
import Citas from './pages/recepcionista/Citas';
import Agenda from './pages/medico/Agenda';
import MedicoCitas from './pages/medico/Citas';

function App() {
    return (
        <AuthProvider>
            <Routes>
                {/* Página pública */}
                <Route path="/login" element={<Login />} />
                <Route path="/registro" element={<RegistroPaciente />} />
                <Route path="/cambiar-contrasena"
                element={
                    <ProtectedRoute soloCambioContrasena>
                        <CambioContrasena />
                    </ProtectedRoute>
                }
            />

                {/* Panel de administrador */}
                <Route
                    path="/admin"
                    element={
                        <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />
                {[
                    ['/admin/usuarios', <Usuarios />],
                    ['/admin/sedes', <Sedes />],
                    ['/admin/especialidades', <Especialidades />],
                    ['/admin/horarios', <Horarios />]
                ].map(([path, pagina]) => (
                    <Route
                        key={path}
                        path={path}
                        element={
                            <ProtectedRoute rolesPermitidos={['ADMINISTRADOR']}>
                                {pagina}
                            </ProtectedRoute>
                        }
                    />
                ))}

                {/* Panel médico */}
                <Route
                    path="/medico"
                    element={
                        <ProtectedRoute rolesPermitidos={['MEDICO']}>
                            <MedicoDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/medico/agenda"
                    element={
                        <ProtectedRoute rolesPermitidos={['MEDICO']}>
                            <Agenda />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/medico/citas"
                    element={
                        <ProtectedRoute rolesPermitidos={['MEDICO']}>
                            <MedicoCitas />
                        </ProtectedRoute>
                    }
                />

                {/* Panel del paciente */}
                <Route
                    path="/paciente"
                    element={
                        <ProtectedRoute rolesPermitidos={['PACIENTE']}>
                            <PacienteDashboard />
                        </ProtectedRoute>
                    }
                />

                 <Route
                    path="/paciente/reservar"
                    element={
                        <ProtectedRoute rolesPermitidos={['PACIENTE']}>
                            <ReservaCita />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/paciente/citas"
                    element={
                        <ProtectedRoute rolesPermitidos={['PACIENTE']}>
                            <MisCitas />
                        </ProtectedRoute>
                    }
                />

                {/* Panel de recepción */}
                <Route
                    path="/recepcionista"
                    element={
                        <ProtectedRoute rolesPermitidos={['RECEPCIONISTA']}>
                            <RecepcionistaDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                  path="/recepcionista/citas"
                  element={
                      <ProtectedRoute rolesPermitidos={['RECEPCIONISTA']}>
                          <Citas />
                      </ProtectedRoute>
                  }
              />
                <Route
                  path="/recepcionista/pacientes"
                  element={
                      <ProtectedRoute rolesPermitidos={['RECEPCIONISTA']}>
                          <Pacientes />
                      </ProtectedRoute>
                  }
              />

                {/* Ruta desconocida */}
                <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
        </AuthProvider>
    );
}

export default App;
