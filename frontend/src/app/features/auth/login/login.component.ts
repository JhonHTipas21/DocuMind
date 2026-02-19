/**
 * DocuMind — Login Component
 *
 * Premium auth page with gradient accent and glass card.
 */

import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink],
    template: `
    <div class="auth-page">
      <div class="auth-card glass-panel animate-in">
        <!-- Header -->
        <div class="auth-header">
          <span class="brand-icon material-icons-round">auto_awesome</span>
          <h1>DocuMind</h1>
          <p>Gestión Documental Inteligente</p>
        </div>

        <!-- Error -->
        @if (error()) {
          <div class="auth-error">
            <span class="material-icons-round">error_outline</span>
            {{ error() }}
          </div>
        }

        <!-- Form -->
        <form (ngSubmit)="onLogin()" class="auth-form">
          <div class="form-group">
            <label for="username">Usuario</label>
            <input
              id="username"
              type="text"
              class="input-field"
              [(ngModel)]="username"
              name="username"
              placeholder="Tu nombre de usuario"
              required
              autocomplete="username"
            />
          </div>

          <div class="form-group">
            <label for="password">Contraseña</label>
            <input
              id="password"
              type="password"
              class="input-field"
              [(ngModel)]="password"
              name="password"
              placeholder="••••••••"
              required
              autocomplete="current-password"
            />
          </div>

          <button type="submit" class="btn-primary btn-full" [disabled]="loading()">
            @if (loading()) {
              <span class="material-icons-round spinner">sync</span>
              Iniciando sesión...
            } @else {
              <span class="material-icons-round">login</span>
              Iniciar Sesión
            }
          </button>
        </form>

        <p class="auth-footer">
          ¿No tienes cuenta?
          <a routerLink="/register" class="link-accent">Regístrate aquí</a>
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

    .auth-card {
      width: 100%;
      max-width: 420px;
      padding: 40px 36px;
    }

    .auth-header {
      text-align: center;
      margin-bottom: 32px;
    }
    .auth-header .brand-icon {
      font-size: 48px;
      background: var(--color-accent-gradient);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .auth-header h1 {
      font-size: 1.75rem;
      font-weight: 800;
      margin-top: 8px;
      color: var(--color-text-primary);
    }
    .auth-header p {
      color: var(--color-text-secondary);
      font-size: 0.9rem;
      margin-top: 4px;
    }

    .auth-error {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px 16px;
      border-radius: var(--radius-sm);
      background: rgba(239, 68, 68, 0.1);
      border: 1px solid rgba(239, 68, 68, 0.3);
      color: var(--color-error);
      font-size: 0.85rem;
      margin-bottom: 20px;
    }
    .auth-error .material-icons-round { font-size: 20px; }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .form-group label {
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--color-text-secondary);
    }

    .btn-full {
      width: 100%;
      justify-content: center;
      padding: 12px;
      margin-top: 8px;
    }

    .auth-footer {
      text-align: center;
      margin-top: 24px;
      font-size: 0.85rem;
      color: var(--color-text-secondary);
    }
    .link-accent {
      color: var(--color-accent-primary);
      text-decoration: none;
      font-weight: 600;
    }
    .link-accent:hover { text-decoration: underline; }
  `],
})
export class LoginComponent {
    username = '';
    password = '';
    loading = signal(false);
    error = signal<string | null>(null);

    constructor(
        private auth: AuthService,
        private router: Router,
    ) { }

    onLogin(): void {
        if (!this.username || !this.password) {
            this.error.set('Por favor completa todos los campos.');
            return;
        }

        this.loading.set(true);
        this.error.set(null);

        this.auth.login(this.username, this.password).subscribe({
            next: () => {
                this.loading.set(false);
                this.router.navigate(['/dashboard']);
            },
            error: (err) => {
                this.loading.set(false);
                this.error.set(
                    err?.error?.detail || 'Credenciales inválidas. Intenta nuevamente.'
                );
            },
        });
    }
}
