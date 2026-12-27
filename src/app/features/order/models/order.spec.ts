import { Order, OrderStatus, PaymentStatus, canPay, describeOrder, isWaiting } from './order';

const order = (status: OrderStatus, paymentStatus: PaymentStatus | null): Order => ({
  code: 'x',
  businessName: 'Local',
  tableName: 'Mesa 1',
  status,
  paymentStatus,
  total: 100,
  createdAt: '',
  expiresAt: '',
  lines: [],
});

describe('order status', () => {
  it('only offers to pay when it cannot charge twice', () => {
    expect(canPay(order('PENDING_PAYMENT', null))).toBe(true);
    expect(canPay(order('PENDING_PAYMENT', 'OPEN'))).toBe(true);
    expect(canPay(order('PENDING_PAYMENT', 'FAILED'))).toBe(true);
    expect(canPay(order('PENDING_PAYMENT', 'PROCESSING'))).toBe(false);
    expect(canPay(order('PENDING_PAYMENT', 'MISMATCH'))).toBe(false);
    expect(canPay(order('RECEIVED', 'APPROVED'))).toBe(false);
    expect(canPay(order('EXPIRED', 'FAILED'))).toBe(false);
  });

  it('keeps asking only while something can change', () => {
    expect(isWaiting(order('PENDING_PAYMENT', null))).toBe(false);
    expect(isWaiting(order('PENDING_PAYMENT', 'OPEN'))).toBe(true);
    expect(isWaiting(order('EXPIRED', 'APPROVED'))).toBe(true);
    expect(isWaiting(order('EXPIRED', 'FAILED'))).toBe(false);
    expect(isWaiting(order('REFUND_IN_PROGRESS', 'APPROVED'))).toBe(true);
    expect(isWaiting(order('RECEIVED', 'APPROVED'))).toBe(true);
    expect(isWaiting(order('READY', 'APPROVED'))).toBe(true);
    expect(isWaiting(order('DELIVERED', 'APPROVED'))).toBe(false);
    expect(isWaiting(order('CANCELED', 'REFUNDED'))).toBe(false);
  });

  it('says the business has it only when it was received', () => {
    expect(describeOrder(order('RECEIVED', 'APPROVED')).detail).toContain('ya recibió');
    expect(describeOrder(order('PENDING_PAYMENT', 'PROCESSING')).detail).toContain('No vuelvas a pagar');
    expect(describeOrder(order('EXPIRED', 'APPROVED')).title).toContain('llegó tarde');
  });
});
