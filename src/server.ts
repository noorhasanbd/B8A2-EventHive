import app from "./app.js";
import config from "./config/index";
import { initDb } from "./db/index";


initDb()
  .then(() => {
    app.listen(config.port, () => console.log(`Running on http://localhost:${config.port}`));
  })
  .catch((err) => {
    console.error("DB connection failed:", err.message);
    process.exit(1);
  });