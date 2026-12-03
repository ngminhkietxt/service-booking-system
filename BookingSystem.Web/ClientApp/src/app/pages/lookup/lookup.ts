import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { AvailabilityResponse, BookingResponse, STATUS_LABELS } from '../../models';
import { AuthService } from '../../auth.service';

const pad = (n: number) => String(n).padStart(2, '0');
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

@Component({
  selector: 'app-lookup',
  imports: [DecimalPipe, FormsModule],
  templateUrl: './lookup.html',
  styleUrl: './lookup.scss',
})
export class Lookup {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  // Khách đã đăng nhập: tự xem lịch của chính mình, không cần nhập số điện thoại
  isCustomer = this.auth.user()?.role === 'customer';
  labels = STATUS_LABELS;
  filters = [{ key: '', label: 'Tất cả' }, ...Object.entries(STATUS_LABELS).map(([key, label]) => ({ key, label }))];
  minDate = today();

  phone = signal('');
  loading = signal(false);
  searched = signal(false);
  error = signal('');
  message = signal('');
  all = signal<BookingResponse[]>([]);
  filter = signal('');
  list = computed(() => (this.filter() ? this.all().filter((b) => b.status === this.filter()) : this.all()));
  phoneOk = computed(() => /^0\d{9,10}$/.test(this.phone().trim()));

  editing = signal<BookingResponse | null>(null);
  newDate = signal('');
  avail = signal<AvailabilityResponse | null>(null);
  loadingSlots = signal(false);
  pick = signal<{ staffId: number; time: string } | null>(null);
  editError = signal('');
  saving = signal(false);

  constructor() {
    const u = this.auth.user();
    if (u?.role === 'customer' && u.phone) {
      this.phone.set(u.phone);
      this.search();
    }
  }

  canChange(b: BookingResponse) {
    return b.status === 'pending' || b.status === 'confirmed';
  }

  private replace(u: BookingResponse) {
    this.all.update((l) => l.map((x) => (x.id === u.id ? u : x)));
  }

  search() {
    if (!this.phoneOk() || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    this.message.set('');
    this.closeEdit();
    this.api.getBookings(this.phone().trim()).subscribe({
      next: (list) => {
        this.all.set(list);
        this.filter.set('');
        this.searched.set(true);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Không tra cứu được. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.');
        this.loading.set(false);
      },
    });
  }

  cancel(b: BookingResponse) {
    if (!confirm(`Hủy lịch #${b.id} (${b.serviceName}, ${b.startTime})?`)) return;
    this.error.set('');
    this.message.set('');
    this.api.cancelBooking(b.id).subscribe({
      next: (u) => {
        this.replace(u);
        if (this.editing()?.id === u.id) this.closeEdit();
        this.message.set(`Đã hủy lịch #${u.id}.`);
      },
      error: (e) => this.error.set(e?.error?.error ?? 'Không hủy được lịch.'),
    });
  }

  startEdit(b: BookingResponse) {
    this.editing.set(b);
    const d = b.startTime.slice(0, 10);
    this.newDate.set(d < this.minDate ? this.minDate : d);
    this.editError.set('');
    this.loadSlots();
  }

  changeDate(value: string) {
    if (!value) return;
    this.newDate.set(value);
    this.loadSlots();
  }

  loadSlots() {
    const b = this.editing();
    if (!b) return;
    this.pick.set(null);
    this.loadingSlots.set(true);
    this.api.getAvailability(b.serviceId, this.newDate()).subscribe({
      next: (a) => {
        this.avail.set(a);
        this.loadingSlots.set(false);
      },
      error: () => {
        this.avail.set(null);
        this.editError.set('Không tải được giờ trống, vui lòng thử lại.');
        this.loadingSlots.set(false);
      },
    });
  }

  chooseSlot(staffId: number, time: string) {
    this.pick.set({ staffId, time });
  }

  saveEdit() {
    const b = this.editing();
    const p = this.pick();
    if (!b || !p || this.saving()) return;
    this.saving.set(true);
    this.editError.set('');
    this.api.rescheduleBooking(b.id, { date: this.newDate(), time: p.time, staffId: p.staffId }).subscribe({
      next: (u) => {
        this.replace(u);
        this.saving.set(false);
        this.closeEdit();
        this.message.set(`Đã đổi lịch #${u.id} sang ${u.startTime}.`);
      },
      error: (e) => {
        this.saving.set(false);
        this.editError.set(e?.error?.error ?? 'Không đổi được lịch, vui lòng thử lại.');
        if (e?.status === 409) this.loadSlots();
      },
    });
  }

  closeEdit() {
    this.editing.set(null);
    this.avail.set(null);
    this.pick.set(null);
    this.editError.set('');
  }
}