import type { Request, Response } from "express";
import * as eventService from "./event.service";
import { AppError, type FieldError } from "../../utils/AppError";

const isNonEmptyString = (v: unknown): v is string =>
  typeof v === "string" && v.trim().length > 0;

export const createEvent = async (req: Request, res: Response) => {
  const { title, description, category, date, location, total_seats, price } = req.body ?? {};
  const errors: FieldError[] = [];

  if (!isNonEmptyString(title))
    errors.push({ field: "title", message: "Title is required" });
  if (!isNonEmptyString(description))
    errors.push({ field: "description", message: "Description is required" });
  if (!isNonEmptyString(category))
    errors.push({ field: "category", message: "Category is required" });
  if (!isNonEmptyString(location))
    errors.push({ field: "location", message: "Location is required" });
  if (typeof date !== "string" || Number.isNaN(Date.parse(date)))
    errors.push({ field: "date", message: "A valid date is required" });
  if (!Number.isInteger(total_seats) || total_seats <= 0)
    errors.push({ field: "total_seats", message: "Must be an integer greater than 0" });
  if (typeof price !== "number" || !Number.isFinite(price) || price < 0)
    errors.push({ field: "price", message: "Must be 0 or greater" });

  if (errors.length) throw new AppError(400, "Validation Error", errors);

  const event = await eventService.createEvent(req.user!.id, {
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    date,
    location: location.trim(),
    total_seats,
    price,
  });

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};