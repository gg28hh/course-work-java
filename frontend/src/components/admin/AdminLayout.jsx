import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import '../../styles/admin.css';

const sections = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/orders', label: 'Orders' },
];

export default function AdminLayout() {
  const [navigationOpen, setNavigationOpen] = useState(false);

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <Link aria-label="Common Goods home" className="wordmark admin-topbar__wordmark" to="/">
          COMMON
          <span>GOODS</span>
        </Link>
        <p className="admin-topbar__label">Store management · Demonstration only</p>
        <div className="admin-topbar__links">
          <a href="/backend/swagger-ui/index.html" rel="noreferrer" target="_blank">
            API documentation
          </a>
          <Link to="/">Return to storefront</Link>
        </div>
      </header>

      <div className="admin-frame">
        <aside className="admin-sidebar">
          <div className="admin-sidebar__heading">
            <p className="eyebrow">Management</p>
            <button
              aria-controls="admin-navigation"
              aria-expanded={navigationOpen}
              className="admin-sidebar__toggle"
              onClick={() => setNavigationOpen((open) => !open)}
              type="button"
            >
              {navigationOpen ? 'Close sections' : 'Sections'}
            </button>
          </div>
          <nav
            aria-label="Administration navigation"
            className={`admin-sidebar__navigation${navigationOpen ? ' admin-sidebar__navigation--open' : ''}`}
            id="admin-navigation"
          >
            {sections.map(({ to, label, end }) => (
              <NavLink
                end={end}
                key={to}
                onClick={() => setNavigationOpen(false)}
                to={to}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <p className="admin-sidebar__notice">
            This interface has no administrator authentication. Management
            requests are sent directly to the unauthenticated coursework API.
          </p>
        </aside>

        <main className="admin-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
