import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Book } from './pages/book/book';
import { Lookup } from './pages/lookup/lookup';
import { AdminLayout } from './pages/admin/admin-layout/admin-layout';
import { AdminBookings } from './pages/admin/admin-bookings/admin-bookings';
import { AdminStats } from './pages/admin/admin-stats/admin-stats';
import { AdminServices } from './pages/admin/admin-services/admin-services';
import { AdminStaff } from './pages/admin/admin-staff/admin-staff';
import { AdminShifts } from './pages/admin/admin-shifts/admin-shifts';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'dat-lich', component: Book },
    { path: 'tra-cuu', component: Lookup },
    {
        path: 'quan-ly',
        component: AdminLayout,
        children: [
            { path: '', redirectTo: 'lich-hen', pathMatch: 'full' },
            { path: 'lich-hen', component: AdminBookings },
            { path: 'thong-ke', component: AdminStats },
            { path: 'dich-vu', component: AdminServices },
            { path: 'nhan-vien', component: AdminStaff },
            { path: 'ca-lam', component: AdminShifts },
        ],
    },
    { path: '**', redirectTo: '' },
];