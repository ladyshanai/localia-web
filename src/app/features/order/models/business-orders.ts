import { BusinessOrder, OrderStatus } from './order';

/** El recorrido de un pedido pagado, en orden. */
const STEPS: OrderStatus[] = ['RECEIVED', 'IN_PREPARATION', 'READY', 'DELIVERED'];

const isFinished = ({ status }: BusinessOrder): boolean => status === 'DELIVERED' || status === 'CANCELED';

export const nextStatus = ({ status }: BusinessOrder): OrderStatus | null =>
  STEPS.includes(status) ? (STEPS[STEPS.indexOf(status) + 1] ?? null) : null;

/** Para corregir un toque por error. */
export const previousStatus = ({ status }: BusinessOrder): OrderStatus | null =>
  STEPS[STEPS.indexOf(status) - 1] ?? null;

/** La API los manda del más nuevo al más viejo. En curso va primero el que más espera. */
export function groupOrders(orders: BusinessOrder[]): { open: BusinessOrder[]; finished: BusinessOrder[] } {
  return {
    open: orders.filter((order) => !isFinished(order)).reverse(),
    finished: orders.filter(isFinished),
  };
}

/** Los que hay que atender y no estaban la última vez. */
export const newArrivals = (orders: BusinessOrder[], known: ReadonlySet<string>): BusinessOrder[] =>
  orders.filter((order) => !known.has(order.code) && (order.status === 'RECEIVED' || order.needsDecision));
