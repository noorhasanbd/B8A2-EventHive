import { Router } from "express";
import * as bookingController from "./booking.controller";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

router.get("/", authenticate, bookingController.getUserBookings);
router.post("/", authenticate, bookingController.createBooking);
router.patch("/:id/cancel", authenticate, bookingController.cancelBooking);

export default router;