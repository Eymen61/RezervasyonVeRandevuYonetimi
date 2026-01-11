import { Routes } from '@angular/router';
import { UserListComponent } from './features/admin/user-list/user-list';
import { ProviderListComponent } from './features/admin/provider-list/provider-list';
import { LoginComponent } from './features/auth/login/login';
import { RegisterComponent } from './features/auth/register/register';
import { AdminDashboardComponent } from './features/dashboard/admin-dashboard/admin-dashboard';
import { CustomerDashboardComponent } from './features/dashboard/customer-dashboard/customer-dashboard';
// Yeni eklediğimiz Provider (Hizmet Sağlayıcı) paneli
import { ProviderDashboardComponent } from './features/dashboard/provider-dashboard/provider-dashboard';
import { ProfileComponent } from './features/profile/profile';
import { AppointmentWizardComponent } from './features/appointment/wizard/wizard';
import { AppointmentsComponent } from './features/appointments/appointments';
import { BrowseProvidersComponent } from './features/browse-providers/browse-providers';
import { ProviderDetailsComponent } from './features/provider-details/provider-details';
import { authGuard, roleGuard, guestGuard } from './guards/auth.guard';


export const routes: Routes = [
    // Uygulama ilk açıldığında login'e git
    { path: '', redirectTo: 'login', pathMatch: 'full' },
    
    // Auth Sayfaları (Sadece giriş yapmamış kullanıcılar)
    { path: 'login', component: LoginComponent, canActivate: [guestGuard] },
    { path: 'register', component: RegisterComponent, canActivate: [guestGuard] },

    // Admin Sayfaları (Sadece Admin rolü)
    { 
        path: 'admin/users', 
        component: UserListComponent, 
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Admin'] }
    },
    { 
        path: 'admin/providers', 
        component: ProviderListComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Admin'] }
    },
    { 
        path: 'admin-dashboard', 
        component: AdminDashboardComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Admin'] }
    },
    
    // Profil (Giriş yapmış herkes)
    { path: 'profile', component: ProfileComponent, canActivate: [authGuard] },

    // Müşteri Sayfaları
    { 
        path: 'browse-providers', 
        component: BrowseProvidersComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Customer'] }
    },
    { 
        path: 'provider-details/:id', 
        component: ProviderDetailsComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Customer'] }
    },
    { 
        path: 'appointments', 
        component: AppointmentsComponent,
        canActivate: [authGuard]
    },
    { 
        path: 'appointment-new', 
        component: AppointmentWizardComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Customer'] }
    },
    { 
        path: 'customer-dashboard', 
        component: CustomerDashboardComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['Customer'] }
    },

    // Hizmet Sağlayıcı Sayfaları
    { 
        path: 'provider-dashboard', 
        component: ProviderDashboardComponent,
        canActivate: [authGuard, roleGuard],
        data: { roles: ['ServiceProvider'] }
    },
    
    // Hatalı bir adres yazılırsa login'e at
    { path: '**', redirectTo: 'login' } 
];