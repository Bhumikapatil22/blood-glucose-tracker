import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="navbar">
        <div className="container navbar-inner">
          <span className="brand">🩸 Sweety</span>
          <nav className="nav-links">
            <NavLink to="/" end>Readings</NavLink>
            <NavLink to="/reports">Reports</NavLink>
          </nav>
          <div className="nav-user">
            <span>{user.name}</span>
            <button className="btn btn-secondary btn-sm" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  );
}
