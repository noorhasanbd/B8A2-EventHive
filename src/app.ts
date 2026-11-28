import express from "express";

const app = express();


app.use(express.json());


app.get("/", (req, res) => {
  res.send("Server is running successfully!");
});

app.get("/")

export default app;