import { pool } from "../../db";
import type { CreateEventInput, Event } from "./event.interface";


export const createEvent = async (organizerId: number, eventData: CreateEventInput): Promise<Event> => {

    const result = await pool.query<Event>(
        `INSERT INTO events (title, description, category, date, location, total_seats, avialable_seats, price, organizer_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
    )
    return result.rows[0]!;
}