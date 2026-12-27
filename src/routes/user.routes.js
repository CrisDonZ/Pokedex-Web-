import { Router } from "express";
import { getUsers, deleteUser} from "../controllers/user.controller.js";
import { authRequired } from "../middlewares/validateToken.js";
import { asyncHandler } from "../middlewares/error.middleware.js";

const router = Router();
//CRUD routes for users 

router.get('/users', authRequired, asyncHandler(getUsers));
router.delete('/users/:id', authRequired, asyncHandler(deleteUser));


export default router;
