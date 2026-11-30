import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { ApiService } from '../../api.service';
import { Service } from '../../models';

@Component({
  selector: 'app-home',
  imports: [DecimalPipe, MatCardModule, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private api = inject(ApiService);
  services = signal<Service[]>([]);
  loading = signal(true);
  error = signal('');

  constructor() {
    this.api.getServices().subscribe({
      next: (list) => {
        this.services.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Không tải được danh sách dịch vụ. Máy chủ có thể đang khởi động, vui lòng thử lại sau ít phút.');
        this.loading.set(false);
      },
    });
  }
}