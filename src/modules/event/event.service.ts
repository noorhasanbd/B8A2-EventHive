import { pool } from "../../db";
import { AppError } from "../../utils/AppError";
import type { CreateEventInput, Event, EventWithOrganizer, UpdateEventInput } from "./event.interface";


export const createEvent = async (organizerId: number, eventData: CreateEventInput): Promise<Event> => {

    const result = await pool.query<Event>(
        `INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
         [
    eventData.title,
    eventData.description,
    eventData.category,
    eventData.date,
    eventData.location,
    eventData.total_seats,
    eventData.total_seats, // available_seats starts equal to total_seats
    eventData.price,
    organizerId,
  ]

    )
    return result.rows[0]!;
}
export const getAllEvents = async (search?: string): Promise<Event[]> => {
  if (search) {
    const result = await pool.query<Event>(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result.rows;
  }

  const result = await pool.query<Event>(
    "SELECT * FROM events ORDER BY created_at DESC"
  );
  return result.rows;
};

export const getEventById = async (id: number): Promise<EventWithOrganizer | undefined> => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );

  const row = result.rows[0];
  if (!row) return undefined;

  const { organizer_name, organizer_email, ...event } = row;
  return {
    ...event,
    organizer: { id: event.organizer_id, name: organizer_name, email: organizer_email },
  };
};


const UPDATABLE_FIELDS = [
  "title", "description", "category", "date", "location", "total_seats", "price",
] as const;

export const updateEvent = async (
  id: number,
  userId: number,
  eventData: UpdateEventInput
): Promise<Event> => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 404, then 403
    const found = await client.query<Event>(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );
    const event = found.rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (event.organizer_id !== userId)
      throw new AppError(403, "You can only update your own events");

    // build SET dynamically: column names come from the fixed list, values are parameters
    const sets: string[] = [];
    const values: unknown[] = [];
    for (const field of UPDATABLE_FIELDS) {
      const value = eventData[field];
      if (value !== undefined) {
        values.push(value);
        sets.push(`${field} = $${values.length}`);
      }
    }

    // seat rule: available_seats = new total - confirmed tickets sold
    if (eventData.total_seats !== undefined) {
      const soldResult = await client.query<{ sold: string }>(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold = Number(soldResult.rows[0]!.sold);
      const available = eventData.total_seats - sold;
      if (available < 0)
        throw new AppError(400, "total_seats cannot be lower than tickets already sold");

      values.push(available);
      sets.push(`available_seats = $${values.length}`);
    }

    sets.push("updated_at = NOW()");
    values.push(id);

    const result = await client.query<Event>(
      `UPDATE events SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values
    );

    await client.query("COMMIT");
    return result.rows[0]!;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

export const deleteEvent = async (id: number, userId: number): Promise<void> => {
  const found = await pool.query<Event>("SELECT * FROM events WHERE id = $1", [id]);
  const event = found.rows[0];
  if (!event) throw new AppError(404, "Event not found");
  if (event.organizer_id !== userId)
    throw new AppError(403, "You can only delete your own events");

  const confirmed = await pool.query<{ count: string }>(
    "SELECT COUNT(*) AS count FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
    [id]
  );
  if (Number(confirmed.rows[0]!.count) > 0)
    throw new AppError(400, "Cannot delete an event that has confirmed bookings");

  // cancelled bookings are removed by ON DELETE CASCADE
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
};