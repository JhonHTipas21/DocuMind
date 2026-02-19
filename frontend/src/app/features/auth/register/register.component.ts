/**
 * DocuMind — Register Component
 *
 * User registration form with password confirmation.
 */

import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
    selector: 'app-register',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    template: `
    <div class="auth-page">
      <div class="auth-card glass-panel animate-in">
        <div class="auth-header">
          <span class="brand-icon material-icons-round">auto_awesome</span>
          <h1>Crear Cuenta</h1>
          <p>Únete a DocuMind</p>
        </div>

        @if (error()) {
          <div class="auth-error">
            <span class="material-icons-round">error_outline</span>
            {{ error() }}
          </div>
        }

        @if (success()) {
          <div class="auth-success">
            <span class="material-icons-round">check_circle</span>
            {{ success() }}
          </div>
        }

        <form (ngSubmit)="onRegister()" class="auth-form">
          <div class="form-row">
            <div class="form-group">
              <label for="first_name">Nombre</label>
              <input id="first_name" type="text" class="input-field"
                [(ngModel)]="formData.first_name" name="first_name"
                placeholder="Juan" />
            </div>
            <div class="form-group">
              <label for="last_name">Apellido</label>
              <input id="last_name" type="text" class="input-field"
                [(ngModel)]="formData.last_name" name="last_name"
                placeholder="Pérez" />
            </div>
          </div>

          <div class="form-group">
            <label for="reg_username">Usuario</label>
            <input id="reg_username" type="text" class="input-field"
              [(ngModel)]="formData.username" name="username"
              placeholder="juanperez" required />
          </div>

          <div class="form-group">
            <label for="reg_email">Correo Electrónico</label>
            <input id="reg_email" type="email" class="input-field"
              [(ngModel)]="formData.email" name="email"
              placeholder="juan@ejemplo.com" required />
          </div>

          <div class="form-group">
            <label for="reg_password">Contraseña</label>
            <input id="reg_password" type="password" class="input-field"
              [(ngModel)]="formData.password" name="password"
              placeholder="Mínimo 8 caracteres" required />
          </div>

          <div class="form-group">
            <label for="reg_confirm">Confirmar Contraseña</label>
            <input id="reg_confirm" type="password" class="input-field"
              [(ngModel)]="formData.password_confirm" name="password_confirm"
              placeholder="Repite la contraseña" required />
          </div>

          <button type="submit" class="btn-primary btn-full" [disabled]="loading()">
            @if (loading()) {
              <span class="material-icons-round spinner">sync</span>
              Creando cuenta...
            } @else {
              <span class="material-icons-round">person_add</span>
              Crear Cuenta
            }
          </button>
        </form>

        <p class="auth-footer">
          ¿Ya tienes cuenta?
          <a routerLink="/login" class="link-accent">Inicia sesión</a>
        </p>
      </div>
    </div>
  `,
    styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background:
        radial-gradient(ellipse at 20% 50%, rgba(99, 102, 241, 0.08) 0%, transparent 50%),
        radial-gradient(ellipse at 80% 20%, rgba(139, 92, 246, 0.06) 0%, transparent 50%),
        var(--color-bg-primary);
    }
    .auth-card { width: 100%; max-width: 460px; padding: 40px 36px; }
    .auth-header { text-align: center; margin-bottom: 32px; }
    .auth-header .brand-icon {
      font-size: 48px; background: var(--color-accent-gradient);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text;
    }
    .auth-header h1 { font-size: 1.5rem; font-weight: 800; margin-top: 8px; }
    .auth-header p { color: var(--color-text-secondary); font-size: 0.9rem; margin-top: 4px; }
    .auth-error {
      display: flex; align-items: center; gap: 8px; padding: 12px 16px;
      border-radius: var(--radius-sm); background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3); color: var(--color-error);
      font-size: 0.85rem; margin-bottom: 20px;
    }
    .auth-success {
      display: flex; align-items: center; gap: 8px; padding: 12px 16px;
      border-radius: var(--radius-sm); background: rgba(16, 185, 129, 0.1);
      border: 1px solid rgba(16, 185, 129, 0.3); color: var(--color-success);
      font-size: 0.85rem; margin-bottom: 20px;
    }
    .auth-form { display: flex; flex-direction: column; gap: 16px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .form-group { display: flex; flex-direction: column; gap: 6px; }
    .form-group label { font-size: 0.85rem; font-weight: 500; color: var(--color-text-secondary); }
    .btn-full { width: 100%; justify-content: center; padding: 12px; margin-top: 8px; }
    .auth-footer { text-align: center; margin-top: 24px; font-size: 0.85rem; color: var(--color-text-secondary); }
    .link-accent { color: var(--color-accent-primary); text-decoration: none; font-weight: 600; }
  `],
})
export class RegisterComponent {
    formData = {
        username: '',
        email: '',
        password: '',
        password_confirm: '',
        first_name: '',
        last_name: '',
    };
    loading = signal(false);
    error = signal<string | null>(null);
    success = signal<string | null>(null);

    constructor(
        private auth: AuthService,
        private router: Router,
    ) { }

    onRegister(): void {
        this.error.set(null);
        this.success.set(null);

        if (this.formData.password !== this.formData.password_confirm) {
            this.error.set('Las contraseñas no coinciden.');
            return;
        }

        this.loading.set(true);

        this.auth.register(this.formData).subscribe({
            next: () => {
                this.loading.set(false);
                this.success.set('Cuenta creada exitosamente. Redirigiendo...');
                setTimeout(() => this.router.navigate(['/login']), 1500);
            },
            error: (err) => {
                this.loading.set(false);
                const errors = err?.error;
                const msg = typeof errors === 'object'
                    ? Object.values(errors).flat().join(' ')
                    : 'Error al crear la cuenta.';
                this.error.set(msg);
            },
        });
    }
}
