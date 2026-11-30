import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface StatsSummary {
    totalBookings: number;
    completed: number;
    cancelled: number;
    revenue: number;
}
export interface StatsItem {
    id: number;
    name: string;
    bookings: number;
    revenue: number;
}
export interface StatsDay {
    date: string;
    bookings: number;
    revenue: number;
}
export interface StatsResponse {
    from: string | null;
    to: string | null;
    summary: StatsSummary;
    byService: StatsItem[];
    byStaff: StatsItem[];
    byDay: StatsDay[];
}

@Injectable({ providedIn: 'root' })
export class StatsService {
    private http = inject(HttpClient);

    getStats(from: string, to: string): Observable<StatsResponse> {
        const params: Record<string, string> = {};
        if (from) params['from'] = from;
        if (to) params['to'] = to;
        return this.http.get<StatsResponse>('/api/stats', { params });
    }
}