import { Router } from 'express';
import { tasksController } from '../controllers/tasksController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createTaskBodySchema,
  listTasksQuerySchema,
  taskIdParamSchema,
  updateTaskBodySchema,
} from '../schemas/taskSchemas.js';

const router = Router();

router.get('/', validate({ query: listTasksQuerySchema }), tasksController.list);
router.get('/:id', validate({ params: taskIdParamSchema }), tasksController.getById);
router.post('/', authenticate, validate({ body: createTaskBodySchema }), tasksController.create);
router.put(
  '/:id',
  authenticate,
  validate({ params: taskIdParamSchema, body: updateTaskBodySchema }),
  tasksController.update,
);
router.delete('/:id', authenticate, validate({ params: taskIdParamSchema }), tasksController.remove);

export default router;
