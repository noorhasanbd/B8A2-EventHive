import { pool } from "../../db";
import { AppError } from "../../utils/AppError";
import type { Event } from "../event/event.interface";
import type { Booking } from "./booking.interface";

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