import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="content-page page-gutter">
      <div className="placeholder-page">
        <p className="eyebrow">404 · Page not found</p>
        <h1>This page isn’t here.</h1>
        <p>Try the products page or head back to the beginning.</p>
        <Link className="text-link" to="/">Return home <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}
