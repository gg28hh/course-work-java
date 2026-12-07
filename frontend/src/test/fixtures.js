export const demoUser = {
  id: 7,
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  createdAt: '2026-12-07T20:00:00',
};

export const mugCartItem = {
  id: 81,
  productId: 5,
  productName: 'Everyday Mug',
  unitPrice: 12.5,
  quantity: 2,
  subtotal: 25,
};

export function makeCart(userId = demoUser.id, items = []) {
  return {
    id: 21,
    userId,
    items,
    totalPrice: items.reduce((total, item) => total + Number(item.subtotal), 0),
  };
}

export const demoOrder = {
  id: 34,
  userId: demoUser.id,
  status: 'PENDING',
  totalPrice: 25,
  createdAt: '2026-12-07T20:00:00',
  items: [
    {
      id: 100,
      productId: 5,
      productName: 'Everyday Mug',
      unitPrice: 12.5,
      quantity: 2,
      subtotal: 25,
    },
  ],
};
