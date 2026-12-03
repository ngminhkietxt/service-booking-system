import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
    selector: 'app-login',
    imports: [FormsModule, RouterLink],
    templateUrl: './login.html',
    styleUrl: './login.scss',
})
export class Login {
    private auth = inject(AuthService);
    private router = inject(Router);
    private route = inject(ActivatedRoute);

    username = signal('');
    password = signal('');
    error = signal('');
    loading = signal(false);

    submit() {
        if (!this.username().trim() || !this.password()) {
            this.error.set('Vui lòng nhập tên đăng nhập và mật khẩu');
            return;
        }
        this.error.set('');
        this.loading.set(true);
        this.auth.login(this.username().trim(), this.password()).subscribe({
            next: (res) => {
                const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
                this.router.navigateByUrl(returnUrl || (res.user.role === 'admin' ? '/quan-ly' : '/dat-lich'));
            },
            error: (err) => {
                this.loading.set(false);
                this.error.set(err.error?.error ?? 'Không đăng nhập được, vui lòng thử lại');
            },
        });
    }
}