import {
  AfterViewInit,
  Component,
  ElementRef,
  NgZone,
  ViewChild,
  inject,
} from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login implements AfterViewInit {
  @ViewChild('googleButton', { static: true })
  private googleButton!: ElementRef<HTMLDivElement>;

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);

  loading = false;
  errorMessage = '';
  loginSuccessful = false;

  ngAfterViewInit(): void {
    this.waitForGoogleLibrary();
  }

  private waitForGoogleLibrary(attempt = 0): void {
    if (typeof google !== 'undefined') {
      try {
        this.initializeGoogleButton();
      } catch (error) {
        console.error('No se pudo inicializar Google Identity Services:', error);
        this.errorMessage =
          'No se pudo inicializar el inicio de sesión de Google.';
      }
      return;
    }

    if (attempt >= 20) {
      this.errorMessage =
        'No se pudo cargar el servicio de inicio de sesión de Google.';
      return;
    }

    window.setTimeout(() => this.waitForGoogleLibrary(attempt + 1), 250);
  }

  private initializeGoogleButton(): void {
    if (!environment.googleClientId) {
      this.errorMessage =
        'Falta configurar el client ID de Google para iniciar sesión.';
      return;
    }

    google.accounts.id.initialize({
      client_id: environment.googleClientId,
      callback: (response) => {
        this.handleGoogleCredential(response);
      },
      auto_select: false,
      cancel_on_tap_outside: true,
    });

    google.accounts.id.renderButton(this.googleButton.nativeElement, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'left',
      width: 320,
      locale: 'es',
    });
  }

  private handleGoogleCredential(
    response: google.accounts.id.CredentialResponse
  ): void {
    if (!response.credential) {
      this.errorMessage = 'Google no devolvió una credencial válida.';
      return;
    }

    this.ngZone.run(() => {
      this.loading = true;
      this.errorMessage = '';
      this.loginSuccessful = false;

      this.authService.loginWithGoogle(response.credential).subscribe({
        next: (authResponse) => {
          console.log('Login correcto:', authResponse);

          this.loading = false;
          this.loginSuccessful = true;
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          console.error('Error al iniciar sesión:', error);

          this.loading = false;
          this.errorMessage =
            error?.error?.message ??
            'No pudimos iniciar sesión. Revisá que el backend esté funcionando.';
        },
      });
    });
  }
}
