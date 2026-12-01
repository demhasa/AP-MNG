import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../AuthContext.jsx';

const ADMIN_MENU = [
  { to: '/admin', icon: 'fa-home', label: 'Paneli kryesor', end: true },
  { to: '/admin/apartments', icon: 'fa-building', label: 'Banesat' },
  { to: '/admin/tenants', icon: 'fa-users', label: 'Qiramarrësit' },
  { to: '/admin/contracts', icon: 'fa-file-alt', label: 'Kontratat' },
  { to: '/admin/payments', icon: 'fa-euro-sign', label: 'Pagesat', end: true },
  { to: '/admin/payments/history', icon: 'fa-history', label: 'Historiku i pagesave' },
  { to: '/admin/maintenance', icon: 'fa-wrench', label: 'Mirëmbajtja' },
  { to: '/admin/reports', icon: 'fa-chart-bar', label: 'Raportet' },
  { to: '/admin/settings', icon: 'fa-cog', label: 'Cilësimet' },
];

const TENANT_MENU = [
  { to: '/tenant', icon: 'fa-home', label: 'Paneli im', end: true },
  { to: '/tenant/apartment', icon: 'fa-building', label: 'Banesa ime' },
  { to: '/tenant/contract', icon: 'fa-file-alt', label: 'Kontrata' },
  { to: '/tenant/payments', icon: 'fa-euro-sign', label: 'Pagesat e mia' },
  { to: '/tenant/maintenance', icon: 'fa-wrench', label: 'Mirëmbajtja' },
  { to: '/tenant/profile', icon: 'fa-user', label: 'Profili im' },
];

export default function Layout({ role }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menu = role === 'ADMIN' ? ADMIN_MENU : TENANT_MENU;

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="app">
      <div className="topbar">
        <div className="topbar-inner">
          <button type="button" className="menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menyja">
            <i className="fa fa-bars"></i>
          </button>
          <span className="brand"><i className="fa fa-building"></i> Menaxhimi i Banesave</span>
          <div className="topbar-user">
            <i className="fa fa-user-circle"></i> {user.firstName} {user.lastName}
            <span className="role-name">({role === 'ADMIN' ? 'Administrator' : 'Qiramarrës'})</span>
            <button type="button" className="logout-link" onClick={handleLogout}>
              <i className="fa fa-sign-out-alt"></i> Dil nga llogaria
            </button>
          </div>
        </div>
      </div>

      <div className="container">
        <div className={'sidebar' + (menuOpen ? ' open' : '')}>
          <div className="sidebar-title">Menyja kryesore</div>
          <ul>
            {menu.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end} onClick={() => setMenuOpen(false)}>
                  <i className={'fa fa-fw ' + item.icon}></i> {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="content">
          <Outlet />
        </div>
      </div>

      <div className="footer">
        &copy; {new Date().getFullYear()} Sistemi i Menaxhimit të Banesave dhe Qirave
      </div>
    </div>
  );
}
