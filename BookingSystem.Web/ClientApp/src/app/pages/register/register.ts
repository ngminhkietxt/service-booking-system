import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth.service';

@Component({
    selector: 'app-register',
    imports: [FormsModule, RouterLink],
    templateUrl: './register.html',
    styleUrl: '../login/login.scss',
})
export class Register {
    private auth = inject(AuthService);
    private router = inject(Router);

    fullName = signal('');
    phone = signal('');
    password = signal('');
    confirm = signal('');
    error = signal('');
    loading = signal(false);

    submit() {
        const name = this.fullName().trim();
        const phone = this.phone().trim();
        if (!name || !phone || !this.password()) {
            this.error.set('Vui lòng nhập đầy đủ họ tên, số điện thoại và mật khẩu');
            return;
        }
        if (!/^0\d{9,10}$/.test(phone)) {
            this.error.set('Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)');
            return;
        }
        if (this.password().length < 6) {
            this.error.set('Mật khẩu tối thiểu 6 ký tự');
            return;
        }
        if (this.password() !== this.confirm()) {
            this.error.set('Mật khẩu nhập lại không khớp');
            return;
        }
        this.error.set('');
        this.loading.set(true);
        this.auth.register(name, phone, this.password()).subscribe({
            next: () => this.router.navigateByUrl('/dat-lich'),
            error: (err) => {
                this.loading.set(false);
                const e = err.error;
                const first = e?.errors ? (Object.values(e.errors) as string[][])[0]?.[0] : null;
                this.error.set(e?.error ?? first ?? 'Không đăng ký được, vui lòng thử lại');
            },
        });
    }
}