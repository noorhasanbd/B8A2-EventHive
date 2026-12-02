
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/modules/auth/auth.service.ts
import bcrypt from "bcryptjs";

// src/db/index.ts
import { Pool } from "pg";

// src/config/index.ts
import dotenv from "dotenv";
dotenv.config();
var config = {
  port: process.env.PORT || 5e3,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d"
};
var config_default = config;

// src/db/index.ts
var pool = new Pool({ connectionString: config_default.databaseUrl });
var initDb = async () => {
  await pool.query("SELECT NOW()");
  console.log("Database connection established successfully");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'attendee'
        CHECK (role IN ('attendee', 'organizer')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      description TEXT NOT NULL,
      category VARCHAR(100) NOT NULL,
      date TIMESTAMPTZ NOT NULL,
      location VARCHAR(255) NOT NULL,
      total_seats INT NOT NULL CHECK (total_seats > 0),
      available_seats INT NOT NULL,
      price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
      organizer_id INT NOT NULL REFERENCES users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (available_seats >= 0 AND available_seats <= total_seats)
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INT NOT NULL REFERENCES users(id),
      tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(10,2) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  console.log("Tables are ready");
};

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
};

// src/modules/users/user.service.ts
var createUser = async (name, email, hashedPassword, role) => {
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
      [name, email.toLowerCase(), hashedPassword, role]
    );
    return result.rows[0];
  } catch (err) {
    if (err.code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw err;
  }
};
var getUserByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email.toLowerCase()
  ]);
  return result.rows[0];
};

// src/modules/auth/auth.service.ts
import jwt from "jsonwebtoken";
var signup = async ({ name, email, password, role }) => {
  const hashed = await bcrypt.hash(password, 10);
  return createUser(name, email, hashed, role ?? "attendee");
};
var login = async (email, password) => {
  const user = await getUserByEmail(email);
  if (!user || !await bcrypt.compare(password, user.password)) {
    throw new AppError(401, "Invalid email or password");
  }
  const options = { expiresIn: config_default.jwtExpiresIn };
  const token = jwt.sign(
    { id: user.id, role: user.role },
    config_default.jwtSecret,
    options
  );
  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
};

// src/modules/auth/auth.controller.ts
var signup2 = async (req, res) => {
  const { name, email, password, role } = req.body ?? {};
  const errors = [];
  if (typeof name !== "string" || !name.trim())
    errors.push({ field: "name", message: "Name is required" });
  if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email))
    errors.push({ field: "email", message: "Valid email is required" });
  if (typeof password !== "string" || password.length < 6)
    errors.push({ field: "password", message: "Password must be at least 6 characters" });
  if (role !== void 0 && role !== "attendee" && role !== "organizer")
    errors.push({ field: "role", message: "Role must be attendee or organizer" });
  if (errors.length) throw new AppError(400, "Validation Error", errors);
  const user = await signup({
    name: name.trim(),
    email,
    password,
    ...role !== void 0 && { role }
  });
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user
  });
};
var login2 = async (req, res) => {
  const { email, password } = req.body ?? {};
  const errors = [];
  if (typeof email !== "string" || !email.trim())
    errors.push({ field: "email", message: "Email is required" });
  if (typeof password !== "string" || !password)
    errors.push({ field: "password", message: "Password is required" });
  if (errors.length) throw new AppError(400, "Validation Error", errors);
  const data = await login(email, password);
  res.status(200).json({
    success: true,
    message: "Login successful",
    data
  });
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", signup2);
router.post("/login", login2);
var auth_route_default = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEvent = async (organizerId, eventData) => {
  const result = await pool.query(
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
      eventData.total_seats,
      // available_seats starts equal to total_seats
      eventData.price,
      organizerId
    ]
  );
  return result.rows[0];
};
var getAllEvents = async (search) => {
  if (search) {
    const result2 = await pool.query(
      `SELECT * FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result2.rows;
  }
  const result = await pool.query(
    "SELECT * FROM events ORDER BY created_at DESC"
  );
  return result.rows;
};
var getEventById = async (id) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) return void 0;
  const { organizer_name, organizer_email, ...event } = row;
  return {
    ...event,
    organizer: { id: event.organizer_id, name: organizer_name, email: organizer_email }
  };
};
var UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
];
var updateEvent = async (id, userId, eventData) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );
    const event = found.rows[0];
    if (!event) throw new AppError(404, "Event not found");
    if (event.organizer_id !== userId)
      throw new AppError(403, "You can only update your own events");
    const sets = [];
    const values = [];
    for (const field of UPDATABLE_FIELDS) {
      const value = eventData[field];
      if (value !== void 0) {
        values.push(value);
        sets.push(`${field} = $${values.length}`);
      }
    }
    if (eventData.total_seats !== void 0) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
         FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold = Number(soldResult.rows[0].sold);
      const available = eventData.total_seats - sold;
      if (available < 0)
        throw new AppError(400, "total_seats cannot be lower than tickets already sold");
      values.push(available);
      sets.push(`available_seats = $${values.length}`);
    }
    sets.push("updated_at = NOW()");
    values.push(id);
    const result = await client.query(
      `UPDATE events SET ${sets.join(", ")} WHERE id = $${values.length} RETURNING *`,
      values
    );
    await client.query("COMMIT");
    return result.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
var deleteEvent = async (id, userId) => {
  const found = await pool.query("SELECT * FROM events WHERE id = $1", [id]);
  const event = found.rows[0];
  if (!event) throw new AppError(404, "Event not found");
  if (event.organizer_id !== userId)
    throw new AppError(403, "You can only delete your own events");
  const confirmed = await pool.query(
    "SELECT COUNT(*) AS count FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
    [id]
  );
  if (Number(confirmed.rows[0].count) > 0)
    throw new AppError(400, "Cannot delete an event that has confirmed bookings");
  await pool.query("DELETE FROM events WHERE id = $1", [id]);
};

// src/modules/event/event.controller.ts
var isNonEmptyString = (v) => typeof v === "string" && v.trim().length > 0;
var createEvent2 = async (req, res) => {
  const { title, description, category, date, location, total_seats, price } = req.body ?? {};
  const errors = [];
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
  const event = await createEvent(req.user.id, {
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    date,
    location: location.trim(),
    total_seats,
    price
  });
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event
  });
};
var getAllEvents2 = async (req, res) => {
  const search = typeof req.query.search === "string" && req.query.search.trim() ? req.query.search.trim() : void 0;
  const events = await getAllEvents(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events
  });
};
var getEventById2 = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid event id");
  const event = await getEventById(id);
  if (!event) throw new AppError(404, "Event not found");
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event
  });
};
var parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid event id");
  return id;
};
var updateEvent2 = async (req, res) => {
  const id = parseId(req.params.id);
  const body = req.body ?? {};
  const errors = [];
  const eventData = {};
  for (const field of ["title", "description", "category", "location"]) {
    if (body[field] !== void 0) {
      if (!isNonEmptyString(body[field]))
        errors.push({ field, message: "Must be a non-empty string" });
      else eventData[field] = body[field].trim();
    }
  }
  if (body.date !== void 0) {
    if (typeof body.date !== "string" || Number.isNaN(Date.parse(body.date)))
      errors.push({ field: "date", message: "A valid date is required" });
    else eventData.date = body.date;
  }
  if (body.total_seats !== void 0) {
    if (!Number.isInteger(body.total_seats) || body.total_seats <= 0)
      errors.push({ field: "total_seats", message: "Must be an integer greater than 0" });
    else eventData.total_seats = body.total_seats;
  }
  if (body.price !== void 0) {
    if (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price < 0)
      errors.push({ field: "price", message: "Must be 0 or greater" });
    else eventData.price = body.price;
  }
  if (errors.length) throw new AppError(400, "Validation Error", errors);
  if (Object.keys(eventData).length === 0)
    throw new AppError(400, "At least one field is required to update");
  const event = await updateEvent(id, req.user.id, eventData);
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event
  });
};
var deleteEvent2 = async (req, res) => {
  const id = parseId(req.params.id);
  await deleteEvent(id, req.user.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null
  });
};

// src/middleware/auth.middleware.ts
import jwt2 from "jsonwebtoken";
var authenticate = (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header) throw new AppError(401, "Authentication required");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : header.trim();
  if (!token) throw new AppError(401, "Authentication required");
  let decoded;
  try {
    decoded = jwt2.verify(token, config_default.jwtSecret);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }
  if (typeof decoded === "string" || typeof decoded.id !== "number" || decoded.role !== "attendee" && decoded.role !== "organizer") {
    throw new AppError(401, "Invalid or expired token");
  }
  req.user = { id: decoded.id, role: decoded.role };
  next();
};
var authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    throw new AppError(403, "You do not have permission to perform this action");
  }
  next();
};

// src/modules/event/event.route.ts
var router2 = Router2();
router2.get("/", getAllEvents2);
router2.get("/:id", getEventById2);
router2.post("/", authenticate, authorize("organizer"), createEvent2);
router2.patch("/:id", authenticate, authorize("organizer"), updateEvent2);
router2.delete("/:id", authenticate, authorize("organizer"), deleteEvent2);
var event_route_default = router2;

// src/middleware/error.middleware.ts
var errorHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...err.errors && { errors: err.errors }
    });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, message: "Invalid JSON body" });
  }
  console.error(err);
  res.status(500).json({ success: false, message: "Internal server error" });
};

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var createBooking = async (attendeeId, eventId, ticketsBooked) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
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
    const inserted = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [eventId, attendeeId, ticketsBooked, totalPrice]
    );
    await client.query("COMMIT");
    return inserted.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
var getUserBookings = async (userId) => {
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
    created_at: row.created_at
  }));
};
var cancelBooking = async (bookingId, userId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );
    const booking = found.rows[0];
    if (!booking) throw new AppError(404, "Booking not found");
    if (booking.attendee_id !== userId)
      throw new AppError(403, "You can only cancel your own bookings");
    if (booking.status === "cancelled")
      throw new AppError(409, "Booking is already cancelled");
    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id]
    );
    const event = eventResult.rows[0];
    if (event.date.getTime() < Date.now())
      throw new AppError(400, "A booking cannot be cancelled after the event has started");
    const updated = await client.query(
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
    return updated.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

// src/modules/booking/booking.controller.ts
var createBooking2 = async (req, res) => {
  const { event_id, tickets_booked } = req.body;
  const errors = [];
  if (!Number.isInteger(event_id) || event_id <= 0) {
    errors.push({
      field: "event_id",
      message: "Event ID must be a positive integer"
    });
  }
  if (!Number.isInteger(tickets_booked || tickets_booked <= 0)) {
    errors.push({ field: "ticket_booked", message: "Must be at least 1" });
  }
  if (errors.length) {
    throw new AppError(400, "Validation Error", errors);
  }
  const booking = await createBooking(req.user.id, event_id, tickets_booked);
  res.status(201).json({ message: "Booking created successfully", booking });
};
var getUserBookings2 = async (req, res) => {
  const bookings = await getUserBookings(req.user.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings
  });
};
var cancelBooking2 = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, "Invalid booking id");
  const booking = await cancelBooking(id, req.user.id);
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking
  });
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.get("/", authenticate, getUserBookings2);
router3.post("/", authenticate, createBooking2);
router3.patch("/:id/cancel", authenticate, cancelBooking2);
var booking_route_default = router3;

// src/app.ts
var app = express();
app.use(express.json());
app.get("/", (_req, res) => {
  res.send("Server is running");
});
app.use("/api/v1/auth", auth_route_default);
app.use("/api/v1/events", event_route_default);
app.use("/api/v1/bookings", booking_route_default);
app.use(errorHandler);
var app_default = app;

// src/server.ts
initDb().then(() => {
  app_default.listen(config_default.port, () => console.log(`Running on http://localhost:${config_default.port}`));
}).catch((err) => {
  console.error("DB connection failed:", err);
  process.exit(1);
});
//# sourceMappingURL=server.js.map