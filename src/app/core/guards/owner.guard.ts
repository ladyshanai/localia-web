import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { BusinessService } from '../../features/business/services/business.service';

/** Solo mejora la navegación: los permisos reales los controla la API. */
export const ownerGuard: CanActivateFn = (route) => {
  const router = inject(Router);
  const businessId = Number(route.paramMap.get('businessId'));

  return inject(BusinessService)
    .getBusinessById(businessId)
    .pipe(
      map((business) =>
        business.role === 'OWNER' || router.createUrlTree(['/business', businessId, 'menu']),
      ),
      catchError(() => of(router.createUrlTree(['/dashboard']))),
    );
};
