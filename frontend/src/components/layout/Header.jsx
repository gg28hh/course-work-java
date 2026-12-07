import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import useCart from '../../hooks/useCart';
import useUser from '../../hooks/useUser';
import UserSelector from './UserSelector';

const navigation = [
  { to: '/products', label: 'Products' },
  { to: '/categories', label: 'Categories' },
  { to: '/orders', label: 'Orders' },
];

function NavigationLinks({ onNavigate }) {
  return navigation.map(({ to, label }) => (
    <NavLink
      className={({ isActive }) =>
        isActive ? 'navigation-link navigation-link--active' : 'navigation-link'
      }
      key={to}
      onClick={onNavigate}
      to={to}
    >
      {label}
    </NavLink>
  ));
}

function CartMark() {
  return (
    <svg
      aria-hidden="true"
      className="cart-mark"
      fill="none"
      viewBox="0 0 24 24"
    >
      <path
        d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 8H6"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
      <circle cx="10" cy="20" r="1.2" fill="currentColor" />
      <circle cx="18" cy="20" r="1.2" fill="currentColor" />
    </svg>
  );
}

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { totalQuantity, loading, error } = useCart();
  const { selectedUserId } = useUser();

  return (
    <header className="site-header">
      <div className="site-header__row page-gutter">
        <Link aria-label="Common Goods home" className="wordmark" to="/">
          COMMON
          <span>GOODS</span>
        </Link>

        <nav aria-label="Main navigation" className="desktop-navigation">
          <NavigationLinks />
        </nav>

        <div className="site-header__actions">
          <div className="desktop-user-selector">
            <UserSelector id="desktop-demo-user" />
          </div>
          <Link
            aria-label={
              selectedUserId !== null && !loading && !error
                ? `Shopping cart, ${totalQuantity} items`
                : 'Shopping cart'
            }
            className="cart-link"
            to="/cart"
          >
            <CartMark />
            <span className="cart-link__label">
              Cart
              {selectedUserId !== null && !loading && !error
                ? ` — ${totalQuantity}`
                : ''}
            </span>
          </Link>
          <button
            aria-controls="mobile-navigation"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="menu-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            type="button"
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className={menuOpen ? 'mobile-navigation mobile-navigation--open' : 'mobile-navigation'}
        id="mobile-navigation"
        hidden={!menuOpen}
      >
        <div className="mobile-navigation__links">
          <NavigationLinks onNavigate={() => setMenuOpen(false)} />
          <NavLink
            className={({ isActive }) =>
              isActive ? 'navigation-link navigation-link--active' : 'navigation-link'
            }
            onClick={() => setMenuOpen(false)}
            to="/profile"
          >
            Profile
          </NavLink>
        </div>
        <UserSelector id="mobile-demo-user" />
      </nav>
    </header>
  );
}
