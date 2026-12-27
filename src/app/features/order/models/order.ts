export interface QuoteLine {
  unitPrice: number | null;
  total: number | null;
  /** Por qué no se puede pedir. Si está, no hay precios. */
  problem: string | null;
}

/** Los precios del carrito. Los calcula siempre el backend. */
export interface Quote {
  /** Una por cada línea del carrito, en el mismo orden. */
  lines: QuoteLine[];
  total: number;
}

export interface OrderLine {
  name: string;
  options: string[];
  note: string | null;
  quantity: number;
  unitPrice: number;
  total: number;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'RECEIVED'
  | 'IN_PREPARATION'
  | 'READY'
  | 'DELIVERED'
  | 'EXPIRED'
  | 'REFUND_IN_PROGRESS'
  | 'CANCELED';

export type PaymentStatus =
  | 'CREATING'
  | 'OPEN'
  | 'PROCESSING'
  | 'APPROVED'
  | 'FAILED'
  | 'REFUNDED'
  | 'CHARGED_BACK'
  | 'MISMATCH';

export interface Order {
  code: string;
  businessName: string;
  tableName: string;
  status: OrderStatus;
  /** El del último intento; null si todavía no empezó a pagar. */
  paymentStatus: PaymentStatus | null;
  total: number;
  createdAt: string;
  expiresAt: string;
  lines: OrderLine[];
}

/** Un pedido pagado, como lo ve el local. */
export interface BusinessOrder {
  code: string;
  tableName: string;
  status: OrderStatus;
  total: number;
  paidAt: string;
  /** El pago se acreditó después de vencer el pedido. */
  needsDecision: boolean;
  refundProblem: string | null;
  /** El cliente desconoció el pago ante su banco. */
  chargedBack: boolean;
  lines: OrderLine[];
}

export const canPay = ({ status, paymentStatus }: Order): boolean =>
  status === 'PENDING_PAYMENT' && (paymentStatus === null || ['CREATING', 'OPEN', 'FAILED'].includes(paymentStatus));

/** Mientras puede cambiar sin que el cliente haga nada. */
export const isWaiting = ({ status, paymentStatus }: Order): boolean =>
  ['RECEIVED', 'IN_PREPARATION', 'READY', 'REFUND_IN_PROGRESS'].includes(status) ||
  (status === 'PENDING_PAYMENT' && paymentStatus !== null) ||
  (status === 'EXPIRED' && (paymentStatus === 'APPROVED' || paymentStatus === 'PROCESSING'));

export interface StatusText {
  title: string;
  detail: string;
  tone: 'ok' | 'warning' | 'error';
}

/** Lo que se le dice al cliente. Nunca promete que el local recibió algo que no está confirmado. */
export function describeOrder(order: Order): StatusText {
  switch (order.status) {
    case 'PENDING_PAYMENT':
      return describePending(order.paymentStatus);
    case 'RECEIVED':
      return { title: '¡Pago confirmado!', detail: 'El local ya recibió tu pedido.', tone: 'ok' };
    case 'IN_PREPARATION':
      return { title: 'En preparación', detail: 'El local está preparando tu pedido.', tone: 'ok' };
    case 'READY':
      return { title: 'Listo', detail: 'Tu pedido está listo.', tone: 'ok' };
    case 'DELIVERED':
      return { title: 'Entregado', detail: '¡Que lo disfrutes!', tone: 'ok' };
    case 'REFUND_IN_PROGRESS':
      return {
        title: 'Cancelado, con devolución en curso',
        detail: 'Todavía estamos esperando que Mercado Pago confirme la devolución.',
        tone: 'warning',
      };
    case 'CANCELED':
      return {
        title: 'Pedido cancelado',
        detail: 'Te devolvimos el total por Mercado Pago. Según tu tarjeta, puede tardar unos días en verse.',
        tone: 'error',
      };
    case 'EXPIRED':
      if (order.paymentStatus === 'APPROVED') {
        return {
          title: 'Tu pago llegó tarde',
          detail: 'El local tiene que aceptar el pedido o devolverte el dinero. Avisale al personal.',
          tone: 'warning',
        };
      }
      return {
        title: 'Pedido vencido',
        detail:
          order.paymentStatus === 'PROCESSING'
            ? 'Mercado Pago todavía está revisando tu pago. No vuelvas a pagar y avisale al personal.'
            : 'Se terminó el tiempo para pagarlo. Podés hacer uno nuevo desde el menú.',
        tone: order.paymentStatus === 'PROCESSING' ? 'warning' : 'error',
      };
  }
}

function describePending(paymentStatus: PaymentStatus | null): StatusText {
  switch (paymentStatus) {
    case 'PROCESSING':
    case 'APPROVED':
      return {
        title: 'Mercado Pago está revisando tu pago',
        detail: 'No vuelvas a pagar. Esta pantalla se actualiza sola.',
        tone: 'warning',
      };
    case 'FAILED':
      return {
        title: 'El pago no se completó',
        detail: 'El local todavía no recibió tu pedido. Podés intentar de nuevo.',
        tone: 'error',
      };
    case 'MISMATCH':
    case 'CHARGED_BACK':
    case 'REFUNDED':
      return {
        title: 'Hay un problema con tu pago',
        detail: 'No vuelvas a pagar. Mostrale esta pantalla al personal del local.',
        tone: 'error',
      };
    default:
      return {
        title: 'Pendiente de pago',
        detail: 'El local lo recibe cuando se confirma el pago.',
        tone: 'warning',
      };
  }
}
