import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ApiService } from '../../../api.service';
import { ManageService } from '../../../manage.service';
import { Service, Staff } from '../../../models';

const PHONE_RE = /^0\d{9,10}$/;

@Component({
  selector: 'app-admin-staff',
  imports: [FormsModule],
  templateUrl: './admin-staff.html',
  styleUrl: './admin-staff.scss',
})
export class AdminStaff {
  private api = inject(ApiService);
  private manage = inject(ManageService);

  staff = signal<Staff[]>([]);
  services = signal<Service[]>([]);
  assigned = signal<Record<number, Service[]>>({});
  loading = signal(true);
  error = signal('');
  message = signal('');

  formOpen = signal(false);
  editingId = signal<number | null>(null);
  fullName = signal('');
  phone = signal('');
  saving = signal(false);
  formError = signal('');
  phoneBad = computed(() => this.phone().trim().length > 0 && !PHONE_RE.test(this.phone().trim()));
  valid = computed(() => this.fullName().trim().length > 0 && !this.phoneBad());

  assignFor = signal<Staff | null>(null);
  chosen = signal<number[]>([]);
  assignSaving = signal(false);
  assignError = signal('');

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    forkJoin({ staff: this.api.getStaff(), services: this.api.getServices() }).subscribe({
      next: ({ staff, services }) => {
        this.staff.set(staff);
        this.services.set(services);
        this.loadAssigned(staff);
      },
      error: () => this.fail(),
    });
  }

  private loadAssigned(staff: Staff[]) {
    if (staff.length === 0) {
      this.assigned.set({});
      this.loading.set(false);
      return;
    }
    forkJoin(staff.map((s) => this.manage.getStaffServices(s.id))).subscribe({
      next: (lists) => {
        const map: Record<number, Service[]> = {};
        staff.forEach((s, i) => (map[s.id] = lists[i]));
        this.assigned.set(map);
        this.loading.set(false);
      },
      error: () => this.fail(),
    });
  }

  private fail() {
    this.error.set('Không tải được dữ liệu. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.');
    this.loading.set(false);
  }

  openAdd() {
    this.assignFor.set(null);
    this.editingId.set(null);
    this.fullName.set('');
    this.phone.set('');
    this.formError.set('');
    this.formOpen.set(true);
  }

  openEdit(s: Staff) {
    this.assignFor.set(null);
    this.editingId.set(s.id);
    this.fullName.set(s.fullName);
    this.phone.set(s.phone ?? '');
    this.formError.set('');
    this.formOpen.set(true);
  }

  closeForm() {
    this.formOpen.set(false);
  }

  save() {
    if (!this.valid() || this.saving()) return;
    const req = { fullName: this.fullName().trim(), phone: this.phone().trim() || null };
    const id = this.editingId();
    this.saving.set(true);
    this.formError.set('');
    const call = id ? this.manage.updateStaff(id, req) : this.manage.createStaff(req);
    call.subscribe({
      next: (s) => {
        this.saving.set(false);
        this.formOpen.set(false);
        this.message.set(id ? `Đã cập nhật nhân viên "${s.fullName}".` : `Đã thêm nhân viên "${s.fullName}".`);
        this.load();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(e?.error?.error ?? 'Không lưu được, vui lòng kiểm tra lại.');
      },
    });
  }

  remove(s: Staff) {
    if (!confirm(`Xóa nhân viên "${s.fullName}"?\nNhân viên sẽ được ẩn đi, lịch sử đặt lịch cũ vẫn được giữ.`)) return;
    this.error.set('');
    this.manage.deleteStaff(s.id).subscribe({
      next: () => {
        this.message.set(`Đã xóa nhân viên "${s.fullName}".`);
        this.load();
      },
      error: (e) => this.error.set(e?.error?.error ?? 'Không xóa được nhân viên.'),
    });
  }

  openAssign(s: Staff) {
    this.formOpen.set(false);
    this.assignFor.set(s);
    this.chosen.set((this.assigned()[s.id] ?? []).map((x) => x.id));
    this.assignError.set('');
  }

  isChosen(id: number) {
    return this.chosen().includes(id);
  }

  toggle(id: number) {
    this.chosen.update((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  }

  saveAssign() {
    const s = this.assignFor();
    if (!s || this.assignSaving()) return;
    this.assignSaving.set(true);
    this.assignError.set('');
    this.manage.assignServices(s.id, this.chosen()).subscribe({
      next: () => {
        this.assignSaving.set(false);
        this.assignFor.set(null);
        this.message.set(`Đã cập nhật dịch vụ của "${s.fullName}".`);
        this.load();
      },
      error: (e) => {
        this.assignSaving.set(false);
        this.assignError.set(e?.error?.error ?? 'Không lưu được, vui lòng thử lại.');
      },
    });
  }

  closeAssign() {
    this.assignFor.set(null);
  }
}