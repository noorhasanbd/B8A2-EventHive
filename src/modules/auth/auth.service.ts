import bcrypt from "bcryptjs";
import type { PublicUser, SignupInput } from "../users/user.interface";
import * as userService from "../users/user.service";
import { AppError } from "../../utils/AppError";
import config from "../../config";
import jwt, { type SignOptions } from "jsonwebtoken";


export const  signup = async ({name,email, password, role}: SignupInput): Promise<PublicUser> => {
    const hashed = await bcrypt.hash(password, 10);

return userService.createUser(name, email, hashed, role ?? "attendee");


}

export const login = async (email: string, password: string) => {
    const user = await userService.getUserByEmail(email);
    if(!user || !(await bcrypt.compare(password, user.password))){
        throw new AppError( 401, "Invalid email or password");
    }
const options = { expiresIn: config.jwtExpiresIn } as SignOptions;

const token = jwt.sign(
  { id: user.id, role: user.role },
  config.jwtSecret,
  options
); 

return { token, user: {id: user.id, name: user.name, email: user.email, role: user.role, }}
    
};
