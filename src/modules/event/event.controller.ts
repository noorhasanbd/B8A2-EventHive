import type { Request, Response } from "express";
import * as eventService from "./event.service";
import { AppError, type FieldError } from "../../utils/AppError";
import type { UpdateEventInput } from "./event.interface";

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
export const getAllEvents = async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" && req.query.search.trim()
      ? req.query.search.trim()
      : undefined;

  const events = await eventService.getAllEvents(search);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

export const getEventById = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid event id");

  const event = await eventService.getEventById(id);
  if (!event) throw new AppError(404, "Event not found");

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

const parseId = (value: unknown): number => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid event id");
  return id;
};

export const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const body = req.body ?? {};
  const errors: FieldError[] = [];
  const eventData: UpdateEventInput = {};

  for (const field of ["title", "description", "category", "location"] as const) {
    if (body[field] !== undefined) {
      if (!isNonEmptyString(body[field]))
        errors.push({ field, message: "Must be a non-empty string" });
      else eventData[field] = body[field].trim();
    }
  }

  if (body.date !== undefined) {
    if (typeof body.date !== "string" || Number.isNaN(Date.parse(body.date)))
      errors.push({ field: "date", message: "A valid date is required" });
    else eventData.date = body.date;
  }

  if (body.total_seats !== undefined) {
    if (!Number.isInteger(body.total_seats) || body.total_seats <= 0)
      errors.push({ field: "total_seats", message: "Must be an integer greater than 0" });
    else eventData.total_seats = body.total_seats;
  }

  if (body.price !== undefined) {
    if (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price < 0)
      errors.push({ field: "price", message: "Must be 0 or greater" });
    else eventData.price = body.price;
  }

  if (errors.length) throw new AppError(400, "Validation Error", errors);
  if (Object.keys(eventData).length === 0)
    throw new AppError(400, "At least one field is required to update");

  const event = await eventService.updateEvent(id, req.user!.id, eventData);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

export const deleteEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  await eventService.deleteEvent(id, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};