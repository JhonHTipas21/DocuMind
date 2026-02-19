/**
 * DocuMind — Root App Component
 *
 * Contains the global layout shell with the navbar
 * and the router outlet for all page content.
 */

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';

@Component({
    selector: 'app-root',
    standalone: true,
    imports: [RouterOutlet, NavbarComponent],
    template: `
    <div class="app-shell">
      <app-navbar />
      <main class="app-main">
        <router-outlet />
      </main>
    </div>
  `,
    styles: [`
    .app-shell {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    .app-main {
      flex: 1;
      padding-top: 64px; /* navbar height */
    }
  `],
})
export class AppComponent {
    title = 'DocuMind';
}
