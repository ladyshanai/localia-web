import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then(
        (component) => component.Login
      ),
  },
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },
  {
    path: ':businessSlug/catalog/:catalogId/item/:itemId',
    loadComponent: () =>
      import('./features/public-catalog/pages/public-item-detail/public-item-detail.component').then(
        (component) => component.PublicItemDetailComponent
      ),
  },
  {
    path: ':businessSlug/catalog/:catalogId',
    loadComponent: () =>
      import('./features/public-catalog/pages/public-catalog/public-catalog.component').then(
        (component) => component.PublicCatalogComponent
      ),
  },
  {
    path: ':businessSlug',
    loadComponent: () =>
      import('./features/public-catalog/pages/public-business/public-business.component').then(
        (component) => component.PublicBusinessComponent
      ),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./core/layout/authenticated-layout/authenticated-layout.component').then(
        (component) => component.AuthenticatedLayoutComponent
      ),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(
            (component) => component.DashboardComponent
          ),
      },
      {
        path: 'business/create',
        loadComponent: () =>
          import('./features/business/pages/create-business/create-business.component').then(
            (component) => component.CreateBusinessComponent
          ),
      },
      {
        path: 'business/:businessId',
        loadComponent: () =>
          import('./features/business/pages/business-detail/business-detail.component').then(
            (component) => component.BusinessDetailComponent
          ),
      },
      {
        path: 'business/:businessId/edit',
        loadComponent: () =>
          import('./features/business/pages/edit-business/edit-business.component').then(
            (component) => component.EditBusinessComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/create',
        loadComponent: () =>
          import('./features/catalog/pages/create-catalog/create-catalog.component').then(
            (component) => component.CreateCatalogComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/:catalogId/edit',
        loadComponent: () =>
          import('./features/catalog/pages/edit-catalog/edit-catalog.component').then(
            (component) => component.EditCatalogComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/:catalogId/categories/create',
        loadComponent: () =>
          import('./features/category/pages/create-category/create-category.component').then(
            (component) => component.CreateCategoryComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/:catalogId/categories/:categoryId/edit',
        loadComponent: () =>
          import('./features/category/pages/edit-category/edit-category.component').then(
            (component) => component.EditCategoryComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/:catalogId/categories/:categoryId/items/create',
        loadComponent: () =>
          import('./features/item/pages/create-item/create-item.component').then(
            (component) => component.CreateItemComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/:catalogId/categories/:categoryId/items/:itemId/edit',
        loadComponent: () =>
          import('./features/item/pages/edit-item/edit-item.component').then(
            (component) => component.EditItemComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs/:catalogId',
        loadComponent: () =>
          import('./features/catalog/pages/catalog-detail/catalog-detail.component').then(
            (component) => component.CatalogDetailComponent
          ),
      },
      {
        path: 'business/:businessId/catalogs',
        loadComponent: () =>
          import('./features/catalog/pages/catalog-list/catalog-list.component').then(
            (component) => component.CatalogListComponent
          ),
      },
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
