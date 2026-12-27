import { Injectable, computed, signal } from '@angular/core';

import { CartLine, MAX_LINES, addLine } from '../models/cart';

interface StoredCart {
  lines: CartLine[];
  requestId: string;
  savedAt: number;
}

/** Un carrito viejo es de otra visita: no se muestra. */
const EXPIRATION_MS = 4 * 60 * 60 * 1000;

/** Carrito de una mesa, guardado en el teléfono para no perderlo al recargar. No guarda precios. */
@Injectable({
  providedIn: 'root',
})
export class CartService {
  private tableCode = '';
  private readonly cart = signal<StoredCart>(this.emptyCart());

  readonly lines = computed(() => this.cart().lines);
  readonly count = computed(() => this.lines().reduce((sum, line) => sum + line.quantity, 0));

  /** Cambia con el carrito, para que reintentar el mismo pedido no lo duplique. */
  get requestId(): string {
    return this.cart().requestId;
  }

  open(tableCode: string): void {
    this.tableCode = tableCode;
    this.cart.set(this.read());
  }

  /** Devuelve false si el carrito está lleno. */
  add(line: CartLine): boolean {
    const lines = addLine(this.lines(), line);
    if (lines.length > MAX_LINES) return false;

    this.save(lines);
    return true;
  }

  setQuantity(index: number, quantity: number): void {
    this.save(this.lines().map((line, i) => (i === index ? { ...line, quantity } : line)));
  }

  remove(index: number): void {
    this.save(this.lines().filter((_, i) => i !== index));
  }

  clear(): void {
    this.save([]);
  }

  private save(lines: CartLine[]): void {
    this.cart.set({ ...this.emptyCart(), lines });
    try {
      localStorage.setItem(this.key(), JSON.stringify(this.cart()));
    } catch {
      // Sin almacenamiento (modo privado), el carrito dura hasta cerrar la página.
    }
  }

  private read(): StoredCart {
    try {
      const stored = JSON.parse(localStorage.getItem(this.key()) ?? 'null') as StoredCart | null;
      if (stored && Date.now() - stored.savedAt < EXPIRATION_MS) return stored;
      localStorage.removeItem(this.key());
    } catch {
      // Un carrito ilegible se descarta.
    }
    return this.emptyCart();
  }

  private emptyCart(): StoredCart {
    return { lines: [], requestId: this.randomId(), savedAt: Date.now() };
  }

  /** crypto.randomUUID no existe si la web se abre por http desde un celular. */
  private randomId(): string {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  }

  private key(): string {
    return `localia_cart_${this.tableCode}`;
  }
}
