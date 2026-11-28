import Sidebar from './Sidebar';
import './DashboardLayout.css';

function DashboardLayout({ children }) {
    return (
        <div className="dashboard-layout">
            <Sidebar />

            <main className="dashboard-layout__content">
                {children}
            </main>
        </div>
    );
}

export default DashboardLayout;