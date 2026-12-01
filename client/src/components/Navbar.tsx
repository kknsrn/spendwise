import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../app/store';
import { logout } from '../features/auth/authSlice';
import { api } from '../app/api';

export default function Navbar() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  return (
    <header className="navbar">
      <div className="inner">
        <Link to="/" className="brand">💰 SpendWise</Link>
        {user && (
          <nav className="row">
            <NavLink to="/" end className="navlink">Dashboard</NavLink>
            <NavLink to="/transactions" className="navlink">Transactions</NavLink>
            <NavLink to="/budgets" className="navlink">Budgets</NavLink>
          </nav>
        )}
        <div className="spacer" />
        {user ? (
          <button
            className="btn sm"
            onClick={() => {
              dispatch(logout());
              dispatch(api.util.resetApiState());
              navigate('/login');
            }}
          >
            Logout
          </button>
        ) : (
          <Link to="/login" className="btn sm primary">Login</Link>
        )}
      </div>
    </header>
  );
}
