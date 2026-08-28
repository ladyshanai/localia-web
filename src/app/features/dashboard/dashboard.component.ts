import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../auth/services/auth.service';
import { BusinessService } from '../business/services/business.service';
import { Business } from '../business/models/business';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly businessService = inject(BusinessService);
  private readonly router = inject(Router);

  userName = 'Usuario';
  userPicture: string | null = null;

  businesses: Business[] = [];

  loadingBusinesses = true;
  businessError = false;

  constructor() {
    const user = this.authService.getCurrentUser();

    if (user) {
      this.userName = user.name;
      this.userPicture = user.pictureUrl ?? null;
    }
  }

  ngOnInit(): void {
    this.loadBusinesses();
  }

  get hasBusiness(): boolean {
    return this.businesses.length > 0;
  }

  loadBusinesses(): void {
    this.loadingBusinesses = true;
    this.businessError = false;

    this.businessService.getBusinesses().subscribe({
      next: (businesses) => {
        this.businesses = businesses;
        this.loadingBusinesses = false;
      },
      error: (error) => {
        console.error('Error cargando negocios', error);
        this.businessError = true;
        this.loadingBusinesses = false;
      },
    });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
