import type { Role } from "../modules/users/user.interface";

declare global{
    namespace Express {
        interface Request {
            user?: {
                id: number;
                role: Role;
            };
        }       
    }       
}