import express from "express";
import authRoutes from "./modules/auth/auth.route";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.send("Server is running");
});

app.use("/api/v1/auth", authRoutes);

app.use(errorHandler);

export default app;
