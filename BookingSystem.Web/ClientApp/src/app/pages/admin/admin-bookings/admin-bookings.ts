import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Observable } from 'rxjs';
import { ApiService } from '../../../api.service';
import { BookingResponse, STATUS_LABELS } from '../../../models';

const pad = (n: number) => String(n).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

// Bước tiếp theo của vòng đời lịch hẹn
const NEXT: Record<string, { to: string; label: string }> = {
  pending: { to: 'confirmed', label: 'Xác nhận' },
  confirmed: { to: 'in_progress', label: 'Bắt đầu phục vụ' },
  in_progress: { to: 'completed', label: 'Hoàn thành' },
};

@Component({
  selector: 'app-admin-bookings',
  imports: [DecimalPipe],
  templateUrl: './admin-bookings.html',
  styleUrl: './admin-bookings.scss',
})
export class AdminBookings {
  private api = inject(ApiService);
  labels = STATUS_LABELS;
  today = todayIso();
  statusFilters = [
    { key: '', label: 'Tất cả' },
    ...Object.entries(STATUS_LABELS).map(([key, label]) => ({ key, label })),
  ];

  date = signal(todayIso());
  status = signal('');
  items = signal<BookingResponse[]>([]);
  loading = signal(false);
  error = signal('');
  message = signal('');
  busyId = signal<number | null>(null);

  total = computed(() => this.items().length);
  active = computed(() => this.items().filter((b) => b.status !== 'cancelled').length);
  revenue = computed(() =>
    this.items().filter((b) => b.status === 'completed').reduce((s, b) => s + b.price, 0)
  );

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.api.getAllBookings(this.date(), this.status()).subscribe({
      next: (list) => {
        this.items.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Không tải được lịch hẹn. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.');
        this.loading.set(false);
      },
    });
  }

  setDate(value: string) {
    this.date.set(value);
    this.message.set('');
    this.load();
  }

  setStatus(key: string) {
    this.status.set(key);
    this.message.set('');
    this.load();
  }

  next(b: BookingResponse) {
    return NEXT[b.status];
  }

  canCancel(b: BookingResponse) {
    return b.status === 'pending' || b.status === 'confirmed';
  }

  advance(b: BookingResponse) {
    const n = NEXT[b.status];
    if (!n) return;
    this.run(this.api.updateStatus(b.id, n.to), `Đã chuyển lịch #${b.id} sang "${this.labels[n.to]}".`, b.id);
  }

  cancel(b: BookingResponse) {
    if (!confirm(`Hủy lịch #${b.id} của ${b.customerName} (${b.startTime})?`)) return;
    this.run(this.api.cancelBooking(b.id), `Đã hủy lịch #${b.id}.`, b.id);
  }

  private run(call: Observable<BookingResponse>, msg: string, id: number) {
    this.busyId.set(id);
    this.error.set('');
    this.message.set('');
    call.subscribe({
      next: () => {
        this.busyId.set(null);
        this.message.set(msg);
        this.load();
      },
      error: (e) => {
        this.busyId.set(null);
        this.error.set(e?.error?.error ?? 'Không thực hiện được, vui lòng thử lại.');
      },
    });
  }
}