import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

export interface AuthUser {
    id: number;
    username: string;
    fullName: string;
    role: 'admin' | 'customer';
    phone: string | null;
}

interface AuthResponse {
    token: string;
    user: AuthUser;
}

const TOKEN_KEY = 'sb_token';
const USER_KEY = 'sb_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private http = inject(HttpClient);
    private router = inject(Router);

    readonly user = signal<AuthUser | null>(this.loadUser());
    readonly isLoggedIn = computed(() => this.user() !== null);
    readonly isAdmin = computed(() => this.user()?.role === 'admin');

    get token(): string | null {
        try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
    }

    login(username: string, password: string): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>('/api/auth/login', { username, password })
            .pipe(tap(r => this.save(r)));
    }

    register(fullName: string, phone: string, password: string): Observable<AuthResponse> {
        return this.http
            .post<AuthResponse>('/api/auth/register', { fullName, phone, password })
            .pipe(tap(r => this.save(r)));
    }

    logout(redirect = true): void {
        try {
            localStorage.removeItem(TOKEN_KEY);
            localStorage.removeItem(USER_KEY);
        } catch { }
        this.user.set(null);
        if (redirect) this.router.navigate(['/dang-nhap']);
    }

    private save(r: AuthResponse): void {
        try {
            localStorage.setItem(TOKEN_KEY, r.token);
            localStorage.setItem(USER_KEY, JSON.stringify(r.user));
        } catch { }
        this.user.set(r.user);
    }

    private loadUser(): AuthUser | null {
        try {
            const raw = localStorage.getItem(USER_KEY);
            return raw && localStorage.getItem(TOKEN_KEY) ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    }
}