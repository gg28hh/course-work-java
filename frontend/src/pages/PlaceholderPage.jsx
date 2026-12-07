import { Link } from 'react-router-dom';

export default function PlaceholderPage({ eyebrow, title, description, children }) {
  return (
    <section className="content-page page-gutter">
      <div className="placeholder-page">
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
        {children}
        <Link className="text-link" to="/products">
          Return to products <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
