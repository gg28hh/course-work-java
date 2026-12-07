import { describe, expect, it } from 'vitest';
import {
  getNextOrderStatuses,
  getOrderStatusActionLabel,
} from '../utils/orderStatusTransitions';

describe('administration order status transitions', () => {
  it('exposes only the backend-permitted actions for each order status', () => {
    expect(getNextOrderStatuses('PENDING')).toEqual(['CONFIRMED', 'CANCELLED']);
    expect(getNextOrderStatuses('CONFIRMED')).toEqual(['SHIPPED', 'CANCELLED']);
    expect(getNextOrderStatuses('SHIPPED')).toEqual(['DELIVERED']);
    expect(getNextOrderStatuses('DELIVERED')).toEqual([]);
    expect(getNextOrderStatuses('CANCELLED')).toEqual([]);
    expect(getNextOrderStatuses('UNKNOWN')).toEqual([]);
  });

  it('provides action labels for supported transitions', () => {
    expect(getOrderStatusActionLabel('CONFIRMED')).toBe('Confirm order');
    expect(getOrderStatusActionLabel('SHIPPED')).toBe('Mark as shipped');
    expect(getOrderStatusActionLabel('DELIVERED')).toBe('Mark as delivered');
    expect(getOrderStatusActionLabel('CANCELLED')).toBe('Cancel order');
  });
});
