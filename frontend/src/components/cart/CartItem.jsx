import { Link } from 'react-router-dom';
import ProductImage from '../product/ProductImage';
import QuantityControl from './QuantityControl';
import { formatPrice } from '../../utils/formatPrice';

export default function CartItem({
  item,
  disabled,
  onQuantityChange,
  onRemove,
}) {
  return (
    <article aria-busy={disabled} className="cart-item">
      <Link
        aria-label={`View ${item.productName}`}
        className="cart-item__image"
        to={`/products/${item.productId}`}
      >
        <ProductImage
          alt={item.productName}
          productId={item.productId}
          src={item.imageUrl}
        />
      </Link>
      <div className="cart-item__details">
        <h2>
          <Link to={`/products/${item.productId}`}>{item.productName}</Link>
        </h2>
        <p>{formatPrice(item.unitPrice)} each</p>
        <button
          className="text-button cart-item__remove"
          disabled={disabled}
          onClick={() => onRemove(item.productId)}
          type="button"
        >
          Remove
        </button>
      </div>
      <QuantityControl
        disabled={disabled}
        onChange={(quantity) => onQuantityChange(item.productId, quantity)}
        productName={item.productName}
        quantity={item.quantity}
      />
      <p className="cart-item__subtotal">{formatPrice(item.subtotal)}</p>
    </article>
  );
}
