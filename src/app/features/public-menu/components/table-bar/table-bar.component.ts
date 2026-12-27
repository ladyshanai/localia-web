import { Component, input } from '@angular/core';

/** Le confirma al cliente desde qué mesa está mirando el menú. */
@Component({
  selector: 'app-table-bar',
  template: `<p>Estás en <strong>{{ name() }}</strong></p>`,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 10;
      display: block;
      padding: 0.6rem 1rem;
      background: #111827;
      color: #fff;
      text-align: center;
      font-size: 0.95rem;
    }

    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
  `,
})
export class TableBarComponent {
  readonly name = input.required<string>();
}
