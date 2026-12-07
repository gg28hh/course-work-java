import { Link } from 'react-router-dom';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import ProductGrid from '../components/product/ProductGrid';
import useProducts from '../hooks/useProducts';
import heroStillLife from '../assets/hero-still-life.svg';

export default function HomePage() {
  const { products, loading, error, retry } = useProducts(4);

  return (
    <>
      <section className="home-hero">
        <div className="home-hero__inner page-gutter">
          <div className="home-hero__copy">
            <p className="eyebrow">A store for everyday life</p>
            <h1>Good products.<br />Better every day.</h1>
            <p className="home-hero__intro">
              A changing collection of useful things, ready to find their place
              in your day.
            </p>
            <Button to="/products">
              Explore products
              <span aria-hidden="true">↗</span>
            </Button>
          </div>
          <figure className="home-hero__art">
            <img
              alt="A studio composition of unbranded retail forms, used as a temporary storefront visual."
              src={heroStillLife}
            />
            <figcaption>COMMON GOODS — EVERYDAY STORE</figcaption>
          </figure>
        </div>
      </section>

      <section aria-labelledby="product-preview-title" className="product-preview page-gutter">
        <div className="section-heading">
          <div>
            <p className="eyebrow">From the current collection</p>
            <h2 id="product-preview-title">A few good finds.</h2>
          </div>
          <Link className="text-link" to="/products">
            Browse products <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {loading ? <LoadingState label="Loading the current collection…" /> : null}
        {!loading && error ? <ErrorState error={error} onRetry={retry} /> : null}
        {!loading && !error && products.length === 0 ? (
          <EmptyState title="The shelves are waiting">
            Products will appear here when they are available from the store.
          </EmptyState>
        ) : null}
        {!loading && !error && products.length > 0 ? (
          <ProductGrid products={products} />
        ) : null}
      </section>

      <section className="home-note">
        <div className="home-note__inner page-gutter">
          <p className="eyebrow">A considered place to start</p>
          <h2>Find something<br />that feels like yours.</h2>
          <p>
            Browse the products currently available in the store. The collection
            can grow with every category.
          </p>
          <Button to="/products" variant="light">
            See the collection
            <span aria-hidden="true">↗</span>
          </Button>
        </div>
      </section>
    </>
  );
}
