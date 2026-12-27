import { Router } from "express";
import { authRequired } from "../middlewares/validateToken.js";
import { asyncHandler } from "../middlewares/error.middleware.js";
import { validateObjectId } from "../middlewares/validateObjectId.js";
import { createTask, getTasks, getTaskById, updateTask, deleteTask } from "../controllers/task.controller.js";

const router = Router();
//CRUD routes for tasks
router.get('/tasks', authRequired, asyncHandler(getTasks));
router.get('/tasks/:id', authRequired, validateObjectId, asyncHandler(getTaskById));
router.post('/tasks', authRequired, asyncHandler(createTask));
router.delete('/tasks/:id', authRequired, validateObjectId, asyncHandler(deleteTask));
router.put('/tasks/:id', authRequired, validateObjectId, asyncHandler(updateTask));

export default router;
// In the code above, we have created a new route for tasks. We have used the authRequired middleware to protect the route. The authRequired middleware will check if the user is authenticated before allowing access to the route. If the user is not authenticated, the middleware will return a 401 status code. If the user is authenticated, the middleware will call the next function to allow access to the route.