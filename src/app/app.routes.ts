import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { ownerGuard } from './core/guards/owner.guard';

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
    path: 'mesa/:tableCode',
    loadComponent: () =>
      import('./features/public-menu/pages/public-menu/public-menu.component').then(
        (component) => component.PublicMenuComponent
      ),
  },
  {
    path: 'mesa/:tableCode/item/:itemId',
    loadComponent: () =>
      import('./features/public-menu/pages/public-item-detail/public-item-detail.component').then(
        (component) => component.PublicItemDetailComponent
      ),
  },
  {
    path: 'mesa/:tableCode/pedido',
    loadComponent: () =>
      import('./features/order/pages/cart/cart.component').then(
        (component) => component.CartComponent
      ),
  },
  {
    path: 'mesa/:tableCode/pedido/:orderCode',
    loadComponent: () =>
      import('./features/order/pages/order-detail/order-detail.component').then(
        (component) => component.OrderDetailComponent
      ),
  },
  {
    path: 'business/:businessId/tables/print',
    canActivate: [authGuard, ownerGuard],
    loadComponent: () =>
      import('./features/table/pages/print-tables/print-tables.component').then(
        (component) => component.PrintTablesComponent
      ),
  },
  {
    path: ':businessSlug/item/:itemId',
    loadComponent: () =>
      import('./features/public-menu/pages/public-item-detail/public-item-detail.component').then(
        (component) => component.PublicItemDetailComponent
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
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/business/pages/business-detail/business-detail.component').then(
            (component) => component.BusinessDetailComponent
          ),
      },
      {
        path: 'business/:businessId/edit',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/business/pages/edit-business/edit-business.component').then(
            (component) => component.EditBusinessComponent
          ),
      },
      {
        path: 'business/:businessId/team',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/team/pages/team/team.component').then(
            (component) => component.TeamComponent
          ),
      },
      {
        path: 'business/:businessId/tables',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/table/pages/tables/tables.component').then(
            (component) => component.TablesComponent
          ),
      },
      {
        path: 'business/:businessId/orders',
        loadComponent: () =>
          import('./features/order/pages/business-orders/business-orders.component').then(
            (component) => component.BusinessOrdersComponent
          ),
      },
      {
        path: 'business/:businessId/payments',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/payment/pages/payment-settings/payment-settings.component').then(
            (component) => component.PaymentSettingsComponent
          ),
      },
      {
        path: 'mercado-pago/conexion',
        loadComponent: () =>
          import('./features/payment/pages/connection-return/connection-return.component').then(
            (component) => component.ConnectionReturnComponent
          ),
      },
      {
        path: 'business/:businessId/menu/categories/create',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/category/pages/create-category/create-category.component').then(
            (component) => component.CreateCategoryComponent
          ),
      },
      {
        path: 'business/:businessId/menu/categories/:categoryId/edit',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/category/pages/edit-category/edit-category.component').then(
            (component) => component.EditCategoryComponent
          ),
      },
      {
        path: 'business/:businessId/menu/categories/:categoryId/items/create',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/item/pages/create-item/create-item.component').then(
            (component) => component.CreateItemComponent
          ),
      },
      {
        path: 'business/:businessId/menu/categories/:categoryId/items/:itemId/edit',
        canActivate: [ownerGuard],
        loadComponent: () =>
          import('./features/item/pages/edit-item/edit-item.component').then(
            (component) => component.EditItemComponent
          ),
      },
      {
        path: 'business/:businessId/menu',
        loadComponent: () =>
          import('./features/menu/pages/menu/menu.component').then(
            (component) => component.MenuComponent
          ),
      },
    ],
  },
  {
    path: ':businessSlug',
    loadComponent: () =>
      import('./features/public-menu/pages/public-menu/public-menu.component').then(
        (component) => component.PublicMenuComponent
      ),
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];
