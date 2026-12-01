import { pool } from "../../db";
import { AppError } from "../../utils/AppError";
import type { Event } from "../event/event.interface";
import type { Booking, BookingWithEvent } from "./booking.interface";


export const createBooking = async (
  attendeeId: number,
  eventId: number,
  ticketsBooked: number
): Promise<Booking> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

   
    const found = await client.query<Event>(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );
    const event = found.rows[0];

    
    if (!event) throw new AppError(404, "Event not found");
    if (event.organizer_id === attendeeId)
      throw new AppError(403, "Organizers cannot book their own events");
    if (event.date.getTime() < Date.now())
      throw new AppError(400, "This event has already passed");
    if (event.avialable_seats < ticketsBooked)
      throw new AppError(400, "Insufficient available seats for this event");

    
    const totalPrice = (Number(event.price) * ticketsBooked).toFixed(2);

   
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [ticketsBooked, eventId]
    );

   
    const inserted = await client.query<Booking>(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [eventId, attendeeId, ticketsBooked, totalPrice]
    );

    await client.query("COMMIT");
    return inserted.rows[0]!;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
export const getUserBookings = async (userId: number): Promise<BookingWithEvent[]> => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title, e.date, e.location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: { id: row.event_id, title: row.title, date: row.date, location: row.location },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBooking = async (bookingId: number, userId: number): Promise<Booking> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 404, then 403, then 409
    const found = await client.query<Booking>(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );
    const booking = found.rows[0];
    if (!booking) throw new AppError(404, "Booking not found");
    if (booking.attendee_id !== userId)
      throw new AppError(403, "You can only cancel your own bookings");
    if (booking.status === "cancelled")
      throw new AppError(409, "Booking is already cancelled");

    // the event must not have started
    const eventResult = await client.query<Event>(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id]
    );
    const event = eventResult.rows[0]!;
    if (event.date.getTime() < Date.now())
      throw new AppError(400, "A booking cannot be cancelled after the event has started");

    const updated = await client.query<Booking>(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1 RETURNING *`,
      [bookingId]
    );

    await client.query(
      `UPDATE events SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query("COMMIT");
    return updated.rows[0]!;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};