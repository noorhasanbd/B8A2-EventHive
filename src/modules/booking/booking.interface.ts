export type BookingStatus = "confirmed" | "cancelled"; 

export interface Booking {

    id: number;
    event_id: number;
    attendee_id: string;
    ticket_booked: number;
    total_price: number;
    status: BookingStatus;
    created_at: Date;
    updated_at: Date;

}

export interface CreateBookingInput {

    event_id: number;
    ticket_booked: number;

}
