const MAX_BACKEND_INTEGER = 2_147_483_647;

export default function QuantityControl({
  productName,
  quantity,
  disabled,
  onChange,
}) {
  return (
    <div aria-label={`Quantity for ${productName}`} className="quantity-control">
      <button
        aria-label={`Decrease quantity for ${productName}`}
        disabled={disabled || quantity <= 1}
        onClick={() => onChange(quantity - 1)}
        type="button"
      >
        −
      </button>
      <span aria-live="polite">{quantity}</span>
      <button
        aria-label={`Increase quantity for ${productName}`}
        disabled={disabled || quantity >= MAX_BACKEND_INTEGER}
        onClick={() => onChange(quantity + 1)}
        type="button"
      >
        +
      </button>
    </div>
  );
}
