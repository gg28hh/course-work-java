import { formatPrice } from '../../utils/formatPrice';

export default function OrderItem({ item }) {
  return (
    <li className="order-item">
      <div>
        <h3>{item.productName}</h3>
        <p>
          {item.quantity} × {formatPrice(item.unitPrice)}
        </p>
      </div>
      <p className="order-item__subtotal">{formatPrice(item.subtotal)}</p>
    </li>
  );
}
