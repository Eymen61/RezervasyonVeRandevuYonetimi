import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';

// Giriş yapmış kullanıcılar için guard
export const authGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (authService.isLoggedIn()) {
        return true;
    }

    // Giriş yapmamışsa login sayfasına yönlendir
    router.navigate(['/login']);
    return false;
};

// Belirli roller için guard
export const roleGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
        router.navigate(['/login']);
        return false;
    }

    const requiredRoles = route.data['roles'] as string[];
    const userRole = authService.getRole();

    if (requiredRoles && userRole && requiredRoles.includes(userRole)) {
        return true;
    }

    // Yetkisiz erişim - kullanıcının kendi dashboard'una yönlendir
    const dashboardRoute = authService.getDashboardRoute();
    router.navigate([dashboardRoute]);
    return false;
};

// Giriş yapmış kullanıcıların login/register sayfalarına erişimini engelle
export const guestGuard: CanActivateFn = (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
        return true;
    }

    // Zaten giriş yapmışsa dashboard'a yönlendir
    const dashboardRoute = authService.getDashboardRoute();
    router.navigate([dashboardRoute]);
    return false;
};
