import { groupOrders, newArrivals, nextStatus, previousStatus } from './business-orders';
import { BusinessOrder, OrderStatus } from './order';

const order = (code: string, status: OrderStatus, needsDecision = false): BusinessOrder => ({
  code,
  tableName: 'Mesa 1',
  status,
  total: 100,
  paidAt: '',
  needsDecision,
  refundProblem: null,
  chargedBack: false,
  lines: [],
});

describe('business orders', () => {
  it('moves one step at a time, only for orders in progress', () => {
    expect(nextStatus(order('a', 'RECEIVED'))).toBe('IN_PREPARATION');
    expect(nextStatus(order('a', 'READY'))).toBe('DELIVERED');
    expect(nextStatus(order('a', 'DELIVERED'))).toBeNull();
    expect(nextStatus(order('a', 'CANCELED'))).toBeNull();
    expect(nextStatus(order('a', 'EXPIRED'))).toBeNull();
    expect(previousStatus(order('a', 'RECEIVED'))).toBeNull();
    expect(previousStatus(order('a', 'DELIVERED'))).toBe('READY');
    expect(previousStatus(order('a', 'REFUND_IN_PROGRESS'))).toBeNull();
  });

  it('puts first the open order that has waited the longest', () => {
    const { open, finished } = groupOrders([
      order('d', 'RECEIVED'),
      order('c', 'DELIVERED'),
      order('b', 'READY'),
      order('a', 'CANCELED'),
    ]);
    expect(open.map(({ code }) => code)).toEqual(['b', 'd']);
    expect(finished.map(({ code }) => code)).toEqual(['c', 'a']);
  });

  it('announces only orders that arrived and need attention', () => {
    const orders = [
      order('new', 'RECEIVED'),
      order('late', 'EXPIRED', true),
      order('seen', 'RECEIVED'),
      order('done', 'DELIVERED'),
    ];
    expect(newArrivals(orders, new Set(['seen'])).map(({ code }) => code)).toEqual(['new', 'late']);
  });
});
