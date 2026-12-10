import { tasksService } from '../services/tasksService.js';

export const tasksController = {
  list(req, res) {
    const result = tasksService.listTasks(req.validated.query);
    res.status(200).json(result);
  },

  getById(req, res) {
    const task = tasksService.getTaskById(req.validated.params.id);
    res.status(200).json({ data: task });
  },

  create(req, res) {
    const task = tasksService.createTask(req.validated.body, req.user);
    res.status(201).location(`/tasks/${task.id}`).json({ data: task });
  },

  update(req, res) {
    const task = tasksService.updateTask(req.validated.params.id, req.validated.body, req.user);
    res.status(200).json({ data: task });
  },

  remove(req, res) {
    const deleted = tasksService.deleteTask(req.validated.params.id, req.user);
    res.status(200).json({ message: 'Task deleted', data: deleted });
  },
};
