import Button from '../components/common/Button';
import ErrorState from '../components/common/ErrorState';
import LoadingState from '../components/common/LoadingState';
import ProductGrid from '../components/product/ProductGrid';
import useProducts from '../hooks/useProducts';

export default function ProductsPage() {
  const { products, loading, error, retry } = useProducts(12);

  return (
    <section className="content-page page-gutter">
      <div className="content-page__heading">
        <p className="eyebrow">The store</p>
        <h1>Products</h1>
        <p className="content-page__intro">
          A first look at what is currently available. Filters and full catalogue
          controls are planned for the next storefront task.
        </p>
      </div>
      {loading ? <LoadingState label="Loading products…" /> : null}
      {!loading && error ? <ErrorState error={error} onRetry={retry} /> : null}
      {!loading && !error ? <ProductGrid products={products} /> : null}
      <div className="content-page__back">
        <Button to="/" variant="secondary">Back to home</Button>
      </div>
    </section>
  );
}
