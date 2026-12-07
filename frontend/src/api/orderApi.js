import { apiClient } from './apiClient';

export const getOrders = (userId, options) =>
  apiClient.get('/api/orders', { ...options, query: { userId } });

export const getOrder = (orderId, options) =>
  apiClient.get(`/api/orders/${encodeURIComponent(orderId)}`, options);

export const checkout = (userId, options) =>
  apiClient.post('/api/orders/checkout', { userId }, options);

export const updateOrderStatus = (orderId, status, options) =>
  apiClient.patch(
    `/api/orders/${encodeURIComponent(orderId)}/status`,
    { status },
    options,
  );
