import { Router } from "express";
import * as eventController from "./event.controller";
import { authenticate, authorize } from "../../middleware/auth.middleware";

const router = Router();

router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getEventById);
router.post("/", authenticate, authorize("organizer"), eventController.createEvent);
router.patch("/:id", authenticate, authorize("organizer"), eventController.updateEvent);
router.delete("/:id", authenticate, authorize("organizer"), eventController.deleteEvent);

export default router;