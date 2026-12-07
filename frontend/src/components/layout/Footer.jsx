import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner page-gutter">
        <div>
          <Link aria-label="Common Goods home" className="wordmark wordmark--footer" to="/">
            COMMON
            <span>GOODS</span>
          </Link>
          <p className="site-footer__note">
            A small storefront built for a university e-commerce project.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="site-footer__links">
          <Link to="/products">Products</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/profile">Demo profile</Link>
          <Link to="/admin">Store management</Link>
        </nav>
        <p className="site-footer__coursework">Coursework storefront · 2026</p>
      </div>
    </footer>
  );
}
