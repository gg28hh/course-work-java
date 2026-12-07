import EmptyState from '../common/EmptyState';
import ProductTile from './ProductTile';

export default function ProductGrid({ products }) {
  if (!products.length) {
    return (
      <EmptyState title="Nothing on the shelves yet">
        Products will appear here when they are available from the store.
      </EmptyState>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductTile key={product.id} product={product} />
      ))}
    </div>
  );
}
