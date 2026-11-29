import bcrypt from "bcryptjs";
import type { PublicUser, SignupInput } from "../users/user.interface";
import * as userService from "../users/user.service";


export const  signup = async ({name,email, password, role}: SignupInput): Promise<PublicUser> => {
    const hashed = await bcrypt.hash(password, 10);

return userService.createUser(name, email, hashed, role ?? "attendee");


}