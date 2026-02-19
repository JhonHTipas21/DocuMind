/**
 * DocuMind — App Configuration
 *
 * Standalone application configuration with routing,
 * HTTP client, NgRx store, and JWT interceptor.
 */

import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { documentsReducer } from './store/documents/documents.reducer';
import { DocumentsEffects } from './store/documents/documents.effects';

export const appConfig: ApplicationConfig = {
    providers: [
        provideRouter(routes),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideAnimations(),
        provideStore({ documents: documentsReducer }),
        provideEffects([DocumentsEffects]),
        provideStoreDevtools({ maxAge: 25, logOnly: false }),
    ],
};
