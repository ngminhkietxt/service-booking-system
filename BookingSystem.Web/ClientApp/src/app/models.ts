export interface Service {
    id: number;
    name: string;
    price: number;
    durationMinutes: number;
}

export interface Staff {
    id: number;
    fullName: string;
    phone?: string | null;
}

export interface StaffSlots {
    staffId: number;
    staffName: string;
    slots: string[];
}

export interface AvailabilityResponse {
    date: string;
    service: Service;
    staff: StaffSlots[];
}

export interface BookingRequest {
    customerName: string;
    customerPhone: string;
    customerEmail?: string | null;
    staffId: number;
    serviceId: number;
    date: string;
    time: string;
    note?: string | null;
}

export interface RescheduleRequest {
    date: string;
    time: string;
    staffId?: number | null;
}

export interface BookingResponse {
    id: number;
    status: string;
    price: number;
    note?: string | null;
    startTime: string;
    endTime: string;
    customerName: string;
    customerPhone: string;
    staffId: number;
    staffName: string;
    serviceId: number;
    serviceName: string;
}

export const STATUS_LABELS: Record<string, string> = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    in_progress: 'Đang phục vụ',
    completed: 'Hoàn thành',
    cancelled: 'Đã hủy',
};