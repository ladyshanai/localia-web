export interface PaymentSettings {
  /** Localia tiene configurado Mercado Pago. */
  available: boolean;
  /** Los cobros son de mentira: solo en desarrollo. */
  testMode: boolean;
  connected: boolean;
  acceptsOrders: boolean;
  /** El permiso venció, se anuló o está por vencer sin poder renovarse. */
  needsReconnection: boolean;
  /** null si la prueba todavía no empezó. */
  trialEndsAt: string | null;
  commissionPercent: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Días que le quedan a la prueba, redondeados para arriba. 0 si ya terminó. */
export const trialDaysLeft = (endsAt: string, now = Date.now()): number =>
  Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / DAY_MS));

/** Aviso para todas las pantallas del dueño: desde 15 días antes, y más fuerte los últimos 3. */
export function trialWarning(
  settings: PaymentSettings,
  now = Date.now(),
): { message: string; urgent: boolean } | null {
  if (!settings.connected || !settings.trialEndsAt) return null;

  const days = trialDaysLeft(settings.trialEndsAt, now);
  if (days === 0 || days > 15) return null;

  const percent = settings.commissionPercent.toLocaleString('es-AR');
  return {
    message:
      `${days === 1 ? 'Queda 1 día' : `Quedan ${days} días`} de prueba sin comisión. ` +
      `Después, Localia cobra el ${percent}% de cada pedido pagado.`,
    urgent: days <= 3,
  };
}
