import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { StatsItem, StatsResponse, StatsService } from '../../../stats.service';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const EMPTY: StatsResponse = {
  from: null, to: null,
  summary: { totalBookings: 0, completed: 0, cancelled: 0, revenue: 0 },
  byService: [], byStaff: [], byDay: [],
};

@Component({
  selector: 'app-admin-stats',
  imports: [DecimalPipe],
  templateUrl: './admin-stats.html',
  styleUrl: './admin-stats.scss',
})
export class AdminStats {
  private api = inject(StatsService);

  from = signal('');
  to = signal('');
  preset = signal<'all' | '7' | 'month' | 'custom'>('all');
  data = signal<StatsResponse>(EMPTY);
  loading = signal(false);
  error = signal('');

  isEmpty = computed(() => {
    const s = this.data().summary;
    return s.totalBookings + s.cancelled === 0;
  });
  cancelRate = computed(() => {
    const s = this.data().summary;
    const all = s.totalBookings + s.cancelled;
    return all ? Math.round((s.cancelled / all) * 100) : 0;
  });
  avgRevenue = computed(() => {
    const s = this.data().summary;
    return s.completed ? Math.round(s.revenue / s.completed) : 0;
  });
  days = computed(() => {
    const list = this.data().byDay;
    const max = Math.max(...list.map((d) => d.revenue), 0);
    return list.map((d) => ({
      ...d,
      label: `${d.date.slice(8, 10)}/${d.date.slice(5, 7)}`,
      pct: max ? Math.max((d.revenue / max) * 100, d.revenue > 0 ? 6 : 0) : 0,
    }));
  });
  services = computed(() => this.bars(this.data().byService));
  staff = computed(() => this.bars(this.data().byStaff));

  constructor() {
    this.load();
  }

  private bars(list: StatsItem[]) {
    const max = Math.max(...list.map((i) => i.bookings), 0);
    return list.map((i) => ({ ...i, pct: max ? (i.bookings / max) * 100 : 0 }));
  }

  setPreset(p: 'all' | '7' | 'month') {
    this.preset.set(p);
    const now = new Date();
    if (p === 'all') {
      this.from.set('');
      this.to.set('');
    } else if (p === '7') {
      const start = new Date();
      start.setDate(now.getDate() - 6);
      this.from.set(iso(start));
      this.to.set(iso(now));
    } else {
      this.from.set(iso(new Date(now.getFullYear(), now.getMonth(), 1)));
      this.to.set(iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)));
    }
    this.load();
  }

  setFrom(v: string) {
    this.from.set(v);
    this.preset.set('custom');
    this.load();
  }

  setTo(v: string) {
    this.to.set(v);
    this.preset.set('custom');
    this.load();
  }

  load() {
    if (this.from() && this.to() && this.from() > this.to()) {
      this.error.set('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.api.getStats(this.from(), this.to()).subscribe({
      next: (d) => {
        this.data.set(d);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Không tải được thống kê. Máy chủ có thể đang khởi động, hãy thử lại sau ít phút.');
        this.loading.set(false);
      },
    });
  }
}