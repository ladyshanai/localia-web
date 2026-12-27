import { PaymentSettings, trialDaysLeft, trialWarning } from './payment-settings';

const NOW = Date.parse('2027-01-10T12:00:00Z');
const inDays = (days: number) => new Date(NOW + days * 24 * 60 * 60 * 1000).toISOString();
const settings = (changes: Partial<PaymentSettings>): PaymentSettings => ({
  available: true,
  testMode: false,
  connected: true,
  acceptsOrders: true,
  needsReconnection: false,
  trialEndsAt: inDays(30),
  commissionPercent: 1,
  ...changes,
});

describe('trial', () => {
  it('rounds days up and never goes below zero', () => {
    expect(trialDaysLeft(inDays(2.1), NOW)).toBe(3);
    expect(trialDaysLeft(inDays(-5), NOW)).toBe(0);
  });

  it('warns 15 days before, and more strongly 3 days before', () => {
    expect(trialWarning(settings({ trialEndsAt: inDays(16) }), NOW)).toBeNull();
    expect(trialWarning(settings({ trialEndsAt: inDays(15) }), NOW)?.urgent).toBe(false);
    expect(trialWarning(settings({ trialEndsAt: inDays(4) }), NOW)?.urgent).toBe(false);
    expect(trialWarning(settings({ trialEndsAt: inDays(3) }), NOW)?.urgent).toBe(true);
    expect(trialWarning(settings({ trialEndsAt: inDays(0.5) }), NOW)?.message).toContain('Queda 1 día');
  });

  it('does not warn once it ended or without an account', () => {
    expect(trialWarning(settings({ trialEndsAt: inDays(-1) }), NOW)).toBeNull();
    expect(trialWarning(settings({ trialEndsAt: null }), NOW)).toBeNull();
    expect(trialWarning(settings({ connected: false, trialEndsAt: inDays(2) }), NOW)).toBeNull();
  });
});
