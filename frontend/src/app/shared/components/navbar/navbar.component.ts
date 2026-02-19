/**
 * DocuMind — Navbar Component
 *
 * Global navigation bar with logo, search, and user menu.
 * Features glassmorphism design and responsive layout.
 */

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { SearchBarComponent } from '../../../features/search/search-bar/search-bar.component';

@Component({
    selector: 'app-navbar',
    standalone: true,
    imports: [CommonModule, RouterLink, RouterLinkActive, SearchBarComponent],
    template: `
    <nav class="navbar">
      <div class="navbar-inner">
        <!-- Logo -->
        <a routerLink="/dashboard" class="navbar-brand">
          <span class="brand-icon material-icons-round">auto_awesome</span>
          <span class="brand-text">DocuMind</span>
        </a>

        <!-- Search (only shown when authenticated) -->
        @if (auth.isAuthenticated()) {
          <div class="navbar-search">
            <app-search-bar />
          </div>
        }

        <!-- Right side -->
        <div class="navbar-actions">
          @if (auth.isAuthenticated()) {
            <a routerLink="/dashboard" routerLinkActive="active" class="nav-link">
              <span class="material-icons-round">dashboard</span>
              <span class="nav-label">Dashboard</span>
            </a>
            <div class="user-menu">
              <span class="user-avatar">
                <span class="material-icons-round">person</span>
              </span>
              <button (click)="auth.logout()" class="btn-logout" title="Cerrar sesión">
                <span class="material-icons-round">logout</span>
              </button>
            </div>
          } @else {
            <a routerLink="/login" class="btn-primary btn-sm">Iniciar Sesión</a>
          }
        </div>
      </div>
    </nav>
  `,
    styles: [`
    .navbar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 64px;
      z-index: 1000;
      background: rgba(10, 14, 26, 0.85);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--color-border);
    }

    .navbar-inner {
      max-width: 1400px;
      margin: 0 auto;
      height: 100%;
      display: flex;
      align-items: center;
      gap: 24px;
      padding: 0 32px;
    }

    .navbar-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      flex-shrink: 0;
    }
    .brand-icon {
      font-size: 28px;
      background: var(--color-accent-gradient);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .brand-text {
      font-size: 1.25rem;
      font-weight: 800;
      color: var(--color-text-primary);
      letter-spacing: -0.02em;
    }

    .navbar-search {
      flex: 1;
      max-width: 520px;
    }

    .navbar-actions {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-left: auto;
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--color-text-secondary);
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 500;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      transition: all var(--transition-fast);
    }
    .nav-link:hover, .nav-link.active {
      color: var(--color-text-primary);
      background: rgba(99, 102, 241, 0.1);
    }
    .nav-link .material-icons-round { font-size: 20px; }
    .nav-label { display: none; }
    @media (min-width: 768px) {
      .nav-label { display: inline; }
    }

    .user-menu {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .user-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--color-bg-card);
      border: 1px solid var(--color-border);
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--color-text-secondary);
    }
    .user-avatar .material-icons-round { font-size: 20px; }

    .btn-logout {
      background: none;
      border: none;
      color: var(--color-text-muted);
      cursor: pointer;
      padding: 6px;
      border-radius: var(--radius-sm);
      transition: all var(--transition-fast);
      display: flex;
      align-items: center;
    }
    .btn-logout:hover {
      color: var(--color-error);
      background: rgba(239, 68, 68, 0.1);
    }
    .btn-logout .material-icons-round { font-size: 20px; }

    .btn-sm { padding: 6px 16px; font-size: 0.8rem; }
  `],
})
export class NavbarComponent {
    constructor(public auth: AuthService) { }
}
