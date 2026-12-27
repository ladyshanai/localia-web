import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CartService } from '../../services/cart.service';

/** Acceso al carrito, fijo abajo. Solo aparece si hay algo. */
@Component({
  selector: 'app-cart-bar',
  imports: [RouterLink],
  template: `
    @if (cart.count() > 0) {
      <a [routerLink]="['/mesa', tableCode(), 'pedido']">
        Ver mi pedido
        <span [attr.aria-label]="cart.count() + ' productos'">{{ cart.count() }}</span>
      </a>
    }
  `,
  styles: `
    :host {
      position: sticky;
      bottom: 0;
      z-index: 10;
      display: block;
      max-width: 680px;
      margin-inline: auto;
      padding: 0 1rem;
    }

    a {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.6rem;
      min-height: 52px;
      margin-bottom: 1rem;
      border-radius: 9999px;
      background: #111827;
      color: #fff;
      font-weight: 700;
      text-decoration: none;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.28);
    }

    a:focus-visible {
      outline: 3px solid #93c5fd;
      outline-offset: 2px;
    }

    span {
      min-width: 1.6rem;
      padding: 0.1rem 0.45rem;
      border-radius: 9999px;
      background: #fff;
      color: #111827;
      text-align: center;
      font-size: 0.9rem;
    }
  `,
})
export class CartBarComponent {
  protected readonly cart = inject(CartService);

  readonly tableCode = input.required<string>();
}
