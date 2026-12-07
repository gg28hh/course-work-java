import { apiClient } from './apiClient';

export const getCart = (userId, options) =>
  apiClient.get(`/api/cart/${encodeURIComponent(userId)}`, options);

export const addCartItem = (item, options) =>
  apiClient.post('/api/cart/items', item, options);

export const updateCartItem = (item, options) =>
  apiClient.put('/api/cart/items', item, options);

export const removeCartItem = ({ userId, productId }, options) =>
  apiClient.delete('/api/cart/items', {
    ...options,
    query: { userId, productId },
  });

export const clearCart = (userId, options) =>
  apiClient.delete(`/api/cart/${encodeURIComponent(userId)}/items`, options);
