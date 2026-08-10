import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-public-menu',
  standalone: true,
  template: '<p>Menú público: {{ slug }}</p>',
})
export class PublicMenuComponent {
  private readonly route = inject(ActivatedRoute);
  protected readonly slug = this.route.snapshot.paramMap.get('slug') ?? '';
}
