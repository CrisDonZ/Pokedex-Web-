import { Router } from "express";
import { getUsers, deleteUser} from "../controllers/user.controller.js";
import { authRequired } from "../middlewares/validateToken.js";

const router = Router();
//CRUD routes for users 

router.get('/users', authRequired, getUsers);
router.delete('/users/:id', authRequired, deleteUser);


export default router;
