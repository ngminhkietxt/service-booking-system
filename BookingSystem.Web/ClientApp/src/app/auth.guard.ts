import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Phải đăng nhập mới vào được
export const loggedInGuard: CanActivateFn = (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    return auth.isLoggedIn()
        ? true
        : router.createUrlTree(['/dang-nhap'], { queryParams: { returnUrl: state.url } });
};

// Chỉ admin mới vào được khu Quản lý
export const adminGuard: CanActivateFn = (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn()) {
        return router.createUrlTree(['/dang-nhap'], { queryParams: { returnUrl: state.url } });
    }
    return auth.isAdmin() ? true : router.createUrlTree(['/']);
};