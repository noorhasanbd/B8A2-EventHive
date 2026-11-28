import {Pool} from "pg";

import config from "../config/index";

export const pool = new Pool({
  connectionString: config.databaseUrl,
});

export const initDb = async () => {

    await pool.query("Select 1");

    console.log("Database connection established successfully.");
}


