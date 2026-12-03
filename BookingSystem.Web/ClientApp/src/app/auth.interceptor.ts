import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const auth = inject(AuthService);
    const token = auth.token;
    const authReq = token && req.url.startsWith('/api/')
        ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
        : req;

    return next(authReq).pipe(
        catchError((err: HttpErrorResponse) => {
            // Token hết hạn hoặc không hợp lệ thì đăng xuất (trừ lúc đang gọi đăng nhập/đăng ký)
            if (err.status === 401 && !req.url.startsWith('/api/auth/') && auth.isLoggedIn()) {
                auth.logout();
            }
            return throwError(() => err);
        }),
    );
};