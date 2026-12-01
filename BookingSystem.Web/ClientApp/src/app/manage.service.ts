import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Service, Staff } from './models';

export interface ServiceRequest {
    name: string;
    price: number;
    durationMinutes: number;
}
export interface StaffRequest {
    fullName: string;
    phone?: string | null;
}
export interface Shift {
    id: number;
    staffId: number;
    staffName: string;
    workDate: string;
    startTime: string;
    endTime: string;
}
export interface ShiftRequest {
    staffId: number;
    workDate: string;
    startTime: string;
    endTime: string;
}

@Injectable({ providedIn: 'root' })
export class ManageService {
    private http = inject(HttpClient);

    createService(req: ServiceRequest): Observable<Service> {
        return this.http.post<Service>('/api/services', req);
    }
    updateService(id: number, req: ServiceRequest): Observable<Service> {
        return this.http.put<Service>(`/api/services/${id}`, req);
    }
    deleteService(id: number): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`/api/services/${id}`);
    }

    createStaff(req: StaffRequest): Observable<Staff> {
        return this.http.post<Staff>('/api/staff', req);
    }
    updateStaff(id: number, req: StaffRequest): Observable<Staff> {
        return this.http.put<Staff>(`/api/staff/${id}`, req);
    }
    deleteStaff(id: number): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`/api/staff/${id}`);
    }
    getStaffServices(id: number): Observable<Service[]> {
        return this.http.get<Service[]>(`/api/staff/${id}/services`);
    }
    assignServices(id: number, serviceIds: number[]): Observable<Service[]> {
        return this.http.put<Service[]>(`/api/staff/${id}/services`, { serviceIds });
    }

    getShifts(staffId: number | null, date: string): Observable<Shift[]> {
        const params: Record<string, string | number> = {};
        if (staffId) params['staffId'] = staffId;
        if (date) params['date'] = date;
        return this.http.get<Shift[]>('/api/shifts', { params });
    }
    createShift(req: ShiftRequest): Observable<Shift> {
        return this.http.post<Shift>('/api/shifts', req);
    }
    deleteShift(id: number): Observable<{ message: string }> {
        return this.http.delete<{ message: string }>(`/api/shifts/${id}`);
    }
}