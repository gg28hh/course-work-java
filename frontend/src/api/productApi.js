import { apiClient } from './apiClient';

export const getProducts = (query, options) =>
  apiClient.get('/products', { ...options, query });

export const getProduct = (id, options) =>
  apiClient.get(`/product/${encodeURIComponent(id)}`, options);

export const createProduct = (product, options) =>
  apiClient.post('/product', product, options);

export const updateProduct = (id, product, options) =>
  apiClient.put(`/product/${encodeURIComponent(id)}`, product, options);

export const deleteProduct = (id, options) =>
  apiClient.delete(`/product/${encodeURIComponent(id)}`, options);
