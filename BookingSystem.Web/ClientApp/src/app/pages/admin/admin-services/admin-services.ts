import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../api.service';
import { ManageService } from '../../../manage.service';
import { Service } from '../../../models';

@Component({
  selector: 'app-admin-services',
  imports: [DecimalPipe, FormsModule],
  templateUrl: './admin-services.html',
  styleUrl: './admin-services.scss',
})
export class AdminServices {
  private api = inject(ApiService);
  private manage = inject(ManageService);

  items = signal<Service[]>([]);
  loading = signal(true);
  error = signal('');
  message = signal('');

  formOpen = signal(false);
  editingId = signal<number | null>(null);
  name = signal('');
  price = signal<number | null>(null);
  duration = signal<number | null>(null);
  saving = signal(false);
  formError = signal('');

  valid = computed(() => {
    const p = this.price();
    const d = this.duration();
    return this.name().trim().length > 0 && p !== null && p >= 0 && d !== null && d >= 1 && d <= 1440;
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.api.getServices().subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Không tải được danh sách dịch vụ. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.');
        this.loading.set(false);
      },
    });
  }

  openAdd() {
    this.editingId.set(null);
    this.name.set('');
    this.price.set(null);
    this.duration.set(30);
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(s: Service) {
    this.editingId.set(s.id);
    this.name.set(s.name);
    this.price.set(s.price);
    this.duration.set(s.durationMinutes);
    this.formError.set('');
    this.formOpen.set(true);
  }

  closeForm() {
    this.formOpen.set(false);
  }

  save() {
    if (!this.valid() || this.saving()) return;
    const req = {
      name: this.name().trim(),
      price: this.price()!,
      durationMinutes: this.duration()!,
    };
    const id = this.editingId();
    this.saving.set(true);
    this.formError.set('');
    const call = id ? this.manage.updateService(id, req) : this.manage.createService(req);
    call.subscribe({
      next: (s) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.message.set(id ? `Đã cập nhật dịch vụ "${s.name}".` : `Đã thêm dịch vụ "${s.name}".`);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(e?.error?.error ?? 'Dữ liệu chưa hợp lệ hoặc không lưu được, vui lòng kiểm tra lại.');
      },
    });
  }

  remove(s: Service) {
    if (!confirm(`Xóa dịch vụ "${s.name}"?\nDịch vụ sẽ được ẩn đi, lịch sử đặt lịch cũ vẫn được giữ.`)) return;
    this.error.set('');
    this.manage.deleteService(s.id).subscribe({
      next: () => {
        this.message.set(`Đã xóa dịch vụ "${s.name}".`);
        this.load();
      },
      error: (e) => this.error.set(e?.error?.error ?? 'Không xóa được dịch vụ.'),
    });
  }
}