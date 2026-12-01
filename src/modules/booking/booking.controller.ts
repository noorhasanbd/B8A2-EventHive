import type { Request, Response } from "express";
import { AppError, type FieldError } from "../../utils/AppError";
import * as bookingService from "./booking.service";

export const createBooking = async (req: Request, res: Response) => {
  const { event_id, tickets_booked } = req.body;
  const errors: FieldError[] = [];
  if (!Number.isInteger(event_id) || event_id <= 0) {
    errors.push({
      field: "event_id",
      message: "Event ID must be a positive integer",
    });
  }
  if(!Number.isInteger(tickets_booked|| tickets_booked <= 0) ){
    errors.push({field:"ticket_booked", message: "Must be at least 1"}); 
  }
  if(errors.length){ throw new AppError(400, "Validation Error", errors);}

  const booking = await bookingService.createBooking(req.user!.id, event_id, tickets_booked);
    res.status(201).json({ message: "Booking created successfully", booking });
};
