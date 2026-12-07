import { Link } from 'react-router-dom';
import Button from '../common/Button';
import ProductImage from './ProductImage';
import { formatPrice } from '../../utils/formatPrice';

export default function ProductTile({ product }) {
  const inStock = Number(product.stockQuantity) > 0;

  return (
    <article className="product-tile">
      <Link
        aria-label={`View ${product.name}`}
        className="product-tile__image-link"
        to={`/products/${product.id}`}
      >
        <ProductImage
          alt={product.name}
          productId={product.id}
          src={null}
        />
      </Link>
      <div className="product-tile__body">
        <div className="product-tile__heading">
          <h3>
            <Link to={`/products/${product.id}`}>{product.name}</Link>
          </h3>
          <p className="product-tile__price">{formatPrice(product.price)}</p>
        </div>
        {product.description ? (
          <p className="product-tile__description">{product.description}</p>
        ) : null}
        <div className="product-tile__actions">
          <span className={inStock ? 'stock-status' : 'stock-status stock-status--empty'}>
            {inStock ? 'In stock' : 'Out of stock'}
          </span>
          <Button
            aria-label={`Add ${product.name} to cart`}
            className="product-tile__add"
            disabled
            title="Cart actions are planned for a later task."
            variant="secondary"
          >
            Add to cart
          </Button>
        </div>
      </div>
    </article>
  );
}
