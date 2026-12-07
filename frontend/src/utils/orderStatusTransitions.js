const NEXT_STATUSES = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const LABELS = {
  CONFIRMED: 'Confirm order',
  SHIPPED: 'Mark as shipped',
  DELIVERED: 'Mark as delivered',
  CANCELLED: 'Cancel order',
};

export function getNextOrderStatuses(status) {
  return NEXT_STATUSES[status] || [];
}

export function getOrderStatusActionLabel(status) {
  return LABELS[status] || 'Update order';
}
