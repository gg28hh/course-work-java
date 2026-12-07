const labels = {
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

export default function OrderStatus({ status }) {
  return (
    <span
      className={`order-status${status === 'CANCELLED' ? ' order-status--cancelled' : ''}`}
    >
      {labels[status] || 'Status unavailable'}
    </span>
  );
}
