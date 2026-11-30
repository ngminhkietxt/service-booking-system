import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Book } from './pages/book/book';
import { Lookup } from './pages/lookup/lookup';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'dat-lich', component: Book },
    { path: 'tra-cuu', component: Lookup },
    { path: '**', redirectTo: '' },
];