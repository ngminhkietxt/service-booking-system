import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { AvailabilityResponse, BookingResponse, Service, StaffSlots } from '../../models';
import { AuthService } from '../../auth.service';

const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const pad = (n: number) => String(n).padStart(2, '0');
const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

@Component({
  selector: 'app-book',
  imports: [DecimalPipe, FormsModule],
  templateUrl: './book.html',
  styleUrl: './book.scss',
})
export class Book {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  // Khách đã đăng nhập: tên và số điện thoại lấy từ tài khoản, không cho sửa
  locked = this.auth.user()?.role === 'customer';

  services = signal<Service[]>([]);
  loadError = signal('');
  service = signal<Service | null>(null);
  date = signal('');
  availability = signal<AvailabilityResponse | null>(null);
  loadingSlots = signal(false);
  staffId = signal<number | null>(null);
  time = signal('');
  customerName = signal('');
  customerPhone = signal('');
  note = signal('');
  submitting = signal(false);
  error = signal('');
  result = signal<BookingResponse | null>(null);

  minDate = toIso(new Date());
  days = [0, 1, 2].map((i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return {
      label: ['Hôm nay', 'Ngày mai', 'Ngày kia'][i],
      sub: `${DAY_NAMES[d.getDay()]} (${pad(d.getDate())}/${pad(d.getMonth() + 1)})`,
      iso: toIso(d),
    };
  });

  isCustomDate = computed(() => !this.days.some((d) => d.iso === this.date()));
  dateParts = computed(() => {
    const [y, m, d] = this.date().split('-').map(Number);
    return { day: DAY_NAMES[new Date(y, m - 1, d).getDay()], text: `${pad(d)}/${pad(m)}/${y}` };
  });
  staffName = computed(
    () => this.availability()?.staff.find((x) => x.staffId === this.staffId())?.staffName ?? ''
  );
  phoneOk = computed(() => /^0\d{9,10}$/.test(this.customerPhone().trim()));
  step1Done = computed(() => !!this.service());
  step3Done = computed(() => !!this.staffId() && !!this.time());
  step4Done = computed(() => this.customerName().trim().length > 0 && this.phoneOk());
  canSubmit = computed(
    () => this.step1Done() && this.step3Done() && this.step4Done() && !this.submitting()
  );

  constructor() {
    this.fillCustomer();
    this.date.set(this.days[0].iso);
    this.api.getServices().subscribe({
      next: (list) => this.services.set(list),
      error: () => this.loadError.set('Không tải được dịch vụ. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.'),
    });
  }

  pickService(s: Service) {
    this.service.set(s);
    this.loadSlots();
  }

  pickDate(iso: string) {
    if (!iso) return;
    this.date.set(iso);
    this.loadSlots();
  }

  pickSlot(st: StaffSlots, t: string) {
    this.staffId.set(st.staffId);
    this.time.set(t);
  }

  loadSlots() {
    const s = this.service();
    this.staffId.set(null);
    this.time.set('');
    this.error.set('');
    if (!s) {
      this.availability.set(null);
      return;
    }
    this.loadingSlots.set(true);
    this.api.getAvailability(s.id, this.date()).subscribe({
      next: (a) => {
        this.availability.set(a);
        this.loadingSlots.set(false);
      },
      error: () => {
        this.availability.set(null);
        this.error.set('Không tải được giờ trống, vui lòng thử lại.');
        this.loadingSlots.set(false);
      },
    });
  }

  submit() {
    if (!this.canSubmit()) return;
    this.submitting.set(true);
    this.error.set('');
    this.api
      .createBooking({
        customerName: this.customerName().trim(),
        customerPhone: this.customerPhone().trim(),
        staffId: this.staffId()!,
        serviceId: this.service()!.id,
        date: this.date(),
        time: this.time(),
        note: this.note().trim() || null,
      })
      .subscribe({
        next: (b) => {
          this.result.set(b);
          this.submitting.set(false);
        },
        error: (e) => {
          this.submitting.set(false);
          if (e?.status === 409) this.loadSlots();
          this.error.set(e?.error?.error ?? 'Không đặt được lịch, vui lòng thử lại.');
        },
      });
  }
  private fillCustomer() {
    const u = this.auth.user();
    if (u?.role === 'customer') {
      this.customerName.set(u.fullName);
      this.customerPhone.set(u.phone ?? '');
    } else {
      this.customerName.set('');
      this.customerPhone.set('');
    }
  }
  reset() {
    this.result.set(null);
    this.service.set(null);
    this.availability.set(null);
    this.staffId.set(null);
    this.time.set('');
    this.fillCustomer();
    this.note.set('');
    this.error.set('');
    this.date.set(this.days[0].iso);
  }
}