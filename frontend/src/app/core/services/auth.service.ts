/**
 * DocuMind — Auth Service
 *
 * Handles JWT token management, login, registration, and user state.
 * Tokens are stored in localStorage for persistence across sessions.
 */

import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
    id: number;
    username: string;
    email: string;
    first_name: string;
    last_name: string;
}

export interface TokenPair {
    access: string;
    refresh: string;
}

export interface RegisterPayload {
    username: string;
    email: string;
    password: string;
    password_confirm: string;
    first_name?: string;
    last_name?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly apiUrl = environment.apiUrl;
    private readonly ACCESS_KEY = 'documind_access_token';
    private readonly REFRESH_KEY = 'documind_refresh_token';

    /** Reactive signal for the current user's username */
    currentUser = signal<string | null>(this.getUsernameFromToken());

    /** Computed signal: is the user currently authenticated? */
    isAuthenticated = computed(() => !!this.currentUser());

    constructor(
        private http: HttpClient,
        private router: Router,
    ) { }

    /** Send login credentials and store the returned JWT tokens. */
    login(username: string, password: string): Observable<TokenPair> {
        return this.http
            .post<TokenPair>(`${this.apiUrl}/auth/token/`, { username, password })
            .pipe(
                tap((tokens) => {
                    this.storeTokens(tokens);
                    this.currentUser.set(username);
                })
            );
    }

    /** Register a new user. */
    register(payload: RegisterPayload): Observable<any> {
        return this.http.post(`${this.apiUrl}/auth/register/`, payload);
    }

    /** Refresh the access token using the stored refresh token. */
    refreshToken(): Observable<{ access: string }> {
        const refresh = this.getRefreshToken();
        return this.http
            .post<{ access: string }>(`${this.apiUrl}/auth/token/refresh/`, { refresh })
            .pipe(
                tap((res) => localStorage.setItem(this.ACCESS_KEY, res.access))
            );
    }

    /** Clear tokens and navigate to login. */
    logout(): void {
        localStorage.removeItem(this.ACCESS_KEY);
        localStorage.removeItem(this.REFRESH_KEY);
        this.currentUser.set(null);
        this.router.navigate(['/login']);
    }

    /** Get the stored access token. */
    getAccessToken(): string | null {
        return localStorage.getItem(this.ACCESS_KEY);
    }

    /** Get the stored refresh token. */
    getRefreshToken(): string | null {
        return localStorage.getItem(this.REFRESH_KEY);
    }

    private storeTokens(tokens: TokenPair): void {
        localStorage.setItem(this.ACCESS_KEY, tokens.access);
        localStorage.setItem(this.REFRESH_KEY, tokens.refresh);
    }

    /** Decode username from JWT payload (base64). */
    private getUsernameFromToken(): string | null {
        const token = this.getAccessToken();
        if (!token) return null;
        try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            return payload.username || payload.user_id?.toString() || null;
        } catch {
            return null;
        }
    }
}
