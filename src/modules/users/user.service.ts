import { pool } from "../../db";
import type { Role, PublicUser } from "./user.interface";


export const createUser = async (
    name: string,
    email: string,
    hashedPassword: string,
    role: Role 
): Promise<PublicUser>=>{

    try{
        const result = await pool.query(
            `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id, name, email, role, created_at, updated_at`,
            [name, email.toLowerCase(), hashedPassword, role]

        )
        return result.rows[0];
    }
    catch (error:any) {
        if( error.code === "23505" && error.constraint === "users_email_key") {
            throw new Error("Email already exists");
        }
        throw error;
    }

}

export const getUserByEmail = async (email: string): Promise<PublicUser | null> => {

    const result = await pool.query(
        `SELECT * FROM users WHERE email = $1`,
        [email.toLowerCase()]
    )
    return result.rows[0];
}