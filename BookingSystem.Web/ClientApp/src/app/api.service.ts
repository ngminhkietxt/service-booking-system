import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import {
    AvailabilityResponse, BookingRequest, BookingResponse, RescheduleRequest, Service, Staff,
} from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
    private http = inject(HttpClient);

    getServices(): Observable<Service[]> {
        return this.http.get<Service[]>('/api/services');
    }

    getStaff(): Observable<Staff[]> {
        return this.http.get<Staff[]>('/api/staff');
    }

    getAvailability(serviceId: number, date: string): Observable<AvailabilityResponse> {
        return this.http.get<AvailabilityResponse>('/api/availability', { params: { serviceId, date } });
    }

    createBooking(req: BookingRequest): Observable<BookingResponse> {
        return this.http.post<BookingResponse>('/api/bookings', req);
    }

    getBookings(phone: string): Observable<BookingResponse[]> {
        return this.http.get<BookingResponse[]>('/api/bookings', { params: { phone } });
    }

    getAllBookings(date: string, status: string): Observable<BookingResponse[]> {
        const params: Record<string, string> = {};
        if (date) params['date'] = date;
        if (status) params['status'] = status;
        return this.http.get<BookingResponse[]>('/api/bookings', { params });
    }

    cancelBooking(id: number): Observable<BookingResponse> {
        return this.http.patch<BookingResponse>(`/api/bookings/${id}/cancel`, {});
    }

    updateStatus(id: number, status: string): Observable<BookingResponse> {
        return this.http.patch<BookingResponse>(`/api/bookings/${id}/status`, { status });
    }

    rescheduleBooking(id: number, req: RescheduleRequest): Observable<BookingResponse> {
        return this.http.put<BookingResponse>(`/api/bookings/${id}/reschedule`, req);
    }
}