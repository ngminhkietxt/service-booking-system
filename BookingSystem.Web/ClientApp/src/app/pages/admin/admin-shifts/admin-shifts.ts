import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, concatMap, forkJoin, from, map, of, toArray } from 'rxjs';
import { ApiService } from '../../../api.service';
import { ManageService, Shift } from '../../../manage.service';
import { Staff } from '../../../models';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const mondayOf = (d: Date) => {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

@Component({
  selector: 'app-admin-shifts',
  imports: [FormsModule],
  templateUrl: './admin-shifts.html',
  styleUrl: './admin-shifts.scss',
})
export class AdminShifts {
  private api = inject(ApiService);
  private manage = inject(ManageService);

  staff = signal<Staff[]>([]);
  shifts = signal<Shift[]>([]);
  weekStart = signal(mondayOf(new Date()));
  loading = signal(true);
  error = signal('');
  message = signal('');

  days = computed(() =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(this.weekStart());
      d.setDate(d.getDate() + i);
      return { iso: iso(d), name: NAMES[i], dm: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`, today: iso(d) === iso(new Date()) };
    })
  );
  rangeLabel = computed(() => `${this.days()[0].dm} – ${this.days()[6].dm}`);
  weekCount = computed(() => {
    const d = this.days();
    return this.shifts().filter((s) => s.workDate >= d[0].iso && s.workDate <= d[6].iso).length;
  });

  formOpen = signal(false);
  formStaffId = signal<number | null>(null);
  formDays = signal<string[]>([]);
  start = signal('09:00');
  end = signal('17:00');
  saving = signal(false);
  formError = signal('');
  valid = computed(
    () => this.formStaffId() !== null && this.formDays().length > 0 && !!this.start() && !!this.end() && this.end() > this.start()
  );

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    forkJoin({ staff: this.api.getStaff(), shifts: this.manage.getShifts(null, '') }).subscribe({
      next: ({ staff, shifts }) => {
        this.staff.set(staff);
        this.shifts.set(shifts);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Không tải được ca làm việc. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.');
        this.loading.set(false);
      },
    });
  }

  cell(staffId: number, dayIso: string): Shift[] {
    return this.shifts()
      .filter((s) => s.staffId === staffId && s.workDate === dayIso)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  shiftWeek(delta: number) {
    const d = new Date(this.weekStart());
    d.setDate(d.getDate() + delta * 7);
    this.weekStart.set(d);
    this.formOpen.set(false);
  }

  thisWeek() {
    this.weekStart.set(mondayOf(new Date()));
    this.formOpen.set(false);
  }

  openAdd(staffId: number | null = null, dayIso: string | null = null) {
    this.formStaffId.set(staffId ?? this.staff()[0]?.id ?? null);
    this.formDays.set([dayIso ?? this.days().find((d) => d.today)?.iso ?? this.days()[0].iso]);
    this.start.set('09:00');
    this.end.set('17:00');
    this.formError.set('');
    this.formOpen.set(true);
  }

  toggleDay(dayIso: string) {
    this.formDays.update((l) => (l.includes(dayIso) ? l.filter((x) => x !== dayIso) : [...l, dayIso]));
  }

  save() {
    if (!this.valid() || this.saving()) return;
    const staffId = this.formStaffId()!;
    const dates = [...this.formDays()].sort();
    this.saving.set(true);
    this.formError.set('');
    this.message.set('');
    this.error.set('');
    from(dates)
      .pipe(
        concatMap((d) =>
          this.manage.createShift({ staffId, workDate: d, startTime: this.start(), endTime: this.end() }).pipe(
            map(() => ({ d, err: '' })),
            catchError((e) => of({ d, err: (e?.error?.error as string) ?? 'Không tạo được ca.' }))
          )
        ),
        toArray()
      )
      .subscribe((results) => {
        this.saving.set(false);
        const ok = results.filter((r) => !r.err).length;
        const failed = results.filter((r) => r.err);
        if (ok) this.message.set(`Đã tạo ${ok} ca làm việc.`);
        if (failed.length) {
          this.formError.set(failed.map((f) => `${f.d.slice(8, 10)}/${f.d.slice(5, 7)}: ${f.err}`).join(' | '));
        } else {
          this.formOpen.set(false);
        }
        this.load();
      });
  }

  removeShift(sh: Shift) {
    const dm = `${sh.workDate.slice(8, 10)}/${sh.workDate.slice(5, 7)}`;
    if (!confirm(`Xóa ca ${sh.startTime}–${sh.endTime} ngày ${dm} của ${sh.staffName}?\nCác lịch đã đặt trong ca này sẽ không bị hủy tự động.`)) return;
    this.error.set('');
    this.message.set('');
    this.manage.deleteShift(sh.id).subscribe({
      next: () => {
        this.message.set('Đã xóa ca làm việc.');
        this.load();
      },
      error: (e) => this.error.set(e?.error?.error ?? 'Không xóa được ca.'),
    });
  }
}