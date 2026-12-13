import { Briefcase, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <div className="brand">
          <div className="brand-icon">
            <Briefcase size={18} />
          </div>
          <span className="brand-name">JobTrail</span>
        </div>

        <div className="navbar-right">
          {user && (
            <div className="user-pill">
              <span className="user-avatar">
                {user.name?.charAt(0).toUpperCase() || 'U'}
              </span>
              <div className="user-meta">
                <span className="user-name">{user.name}</span>
                <span className="user-email">{user.email}</span>
              </div>
            </div>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
            <LogOut size={15} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
