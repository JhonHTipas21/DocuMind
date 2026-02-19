/**
 * DocuMind — Application Routes
 *
 * Lazy-loaded routes for all feature modules with auth guard protection.
 */

import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
    {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
    },
    {
        path: 'login',
        loadComponent: () =>
            import('./features/auth/login/login.component').then(m => m.LoginComponent),
    },
    {
        path: 'register',
        loadComponent: () =>
            import('./features/auth/register/register.component').then(m => m.RegisterComponent),
    },
    {
        path: 'dashboard',
        loadComponent: () =>
            import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
        canActivate: [authGuard],
    },
    {
        path: 'document/:id',
        loadComponent: () =>
            import('./features/viewer/viewer.component').then(m => m.ViewerComponent),
        canActivate: [authGuard],
    },
    {
        path: 'search',
        loadComponent: () =>
            import('./features/search/search-results/search-results.component').then(m => m.SearchResultsComponent),
        canActivate: [authGuard],
    },
    {
        path: '**',
        redirectTo: 'dashboard',
    },
];
