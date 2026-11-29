import { pool } from "../../db";
import { AppError } from "../../utils/AppError";
import type { Role, PublicUser, User } from "./user.interface";

export const createUser = async (
  name: string,
  email: string,
  hashedPassword: string,
  role: Role,
): Promise<PublicUser> => {
  try {
    const result = await pool.query<PublicUser>(
      `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
      [name, email.toLowerCase(), hashedPassword, role],
    );
    return result.rows[0]!;
  } catch (err: any) {
    if (err.code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw err;
  }
};

export const getUserByEmail = async (email: string): Promise<User | null> => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email.toLowerCase(),
  ]);
  return result.rows[0];
};
