import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Book } from './pages/book/book';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'dat-lich', component: Book },
    { path: '**', redirectTo: '' },
];