import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AvailabilityResponse, BookingRequest, BookingResponse, Service, Staff } from './models';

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
}