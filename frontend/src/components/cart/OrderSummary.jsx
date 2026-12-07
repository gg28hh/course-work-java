import Button from '../common/Button';
import { formatPrice } from '../../utils/formatPrice';

export default function OrderSummary({
  totalQuantity,
  totalPrice,
  checkoutDisabled = false,
  checkoutLabel = 'Continue to checkout',
}) {
  return (
    <aside aria-labelledby="order-summary-title" className="order-summary">
      <p className="eyebrow">The current total</p>
      <h2 id="order-summary-title">Order summary</h2>
      <dl>
        <div>
          <dt>Items</dt>
          <dd>{totalQuantity}</dd>
        </div>
        <div>
          <dt>Subtotal</dt>
          <dd>{formatPrice(totalPrice)}</dd>
        </div>
        <div className="order-summary__total">
          <dt>Total</dt>
          <dd>{formatPrice(totalPrice)}</dd>
        </div>
      </dl>
      <p className="order-summary__note">
        Stock is checked again when your order is placed.
      </p>
      <Button
        className="order-summary__action"
        disabled={checkoutDisabled}
        to="/checkout"
      >
        {checkoutLabel}
      </Button>
    </aside>
  );
}
