import express from "express";
import authRoutes from "./modules/auth/auth.route";
import eventRoutes from "./modules/event/event.route";
import { errorHandler } from "./middleware/error.middleware";
import bookingRoutes from "./modules/booking/booking.route";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Server is running");
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use(errorHandler);

export default app;
