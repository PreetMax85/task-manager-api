import { randomUUID } from 'node:crypto';
import { tasksStore } from '../store/tasksStore.js';
import { AppError } from '../utils/appError.js';

const PRIORITY_WEIGHT = { low: 1, medium: 2, high: 3 };

function assertCanMutate(task, user) {
  if (task.ownerId !== user.id && user.role !== 'admin') {
    throw new AppError(403, 'You do not have permission to modify this task', 'FORBIDDEN');
  }
}

function compareTasks(a, b, sortBy, order) {
  let diff = 0;

  if (sortBy === 'priority') {
    diff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
  } else if (sortBy === 'completed') {
    diff = Number(a.completed) - Number(b.completed);
  } else if (sortBy === 'title') {
    diff = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
  } else {
    diff = a[sortBy].localeCompare(b[sortBy]);
  }

  if (diff === 0) {
    diff = a.id.localeCompare(b.id);
  }

  return order === 'asc' ? diff : -diff;
}

export const tasksService = {
  listTasks({ completed, priority, search, sortBy, order, page, limit }) {
    const query = search?.toLowerCase();
    const prioritySet = priority ? new Set(priority) : null;

    const filtered = tasksStore.findAll().filter((task) => {
      if (completed !== undefined && task.completed !== completed) return false;
      if (prioritySet && !prioritySet.has(task.priority)) return false;
      if (query) {
        const inTitle = task.title.toLowerCase().includes(query);
        const inDesc = task.description.toLowerCase().includes(query);
        if (!inTitle && !inDesc) return false;
      }
      return true;
    });

    filtered.sort((a, b) => compareTasks(a, b, sortBy, order));

    const totalItems = filtered.length;
    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
    const start = (page - 1) * limit;
    const data = filtered.slice(start, start + limit);

    return {
      data,
      meta: {
        totalItems,
        totalPages,
        currentPage: page,
        limit,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1 && totalPages > 0,
      },
    };
  },

  getTaskById(id) {
    const task = tasksStore.findById(id);
    if (!task) {
      throw new AppError(404, `Task ${id} not found`, 'TASK_NOT_FOUND');
    }
    return task;
  },

  createTask(input, user) {
    const now = new Date().toISOString();
    const task = {
      id: randomUUID(),
      title: input.title,
      description: input.description,
      completed: input.completed,
      priority: input.priority,
      ownerId: user.id,
      createdAt: now,
      updatedAt: now,
    };
    return tasksStore.create(task);
  },

  updateTask(id, input, user) {
    const existing = this.getTaskById(id);
    assertCanMutate(existing, user);

    const updated = {
      ...existing,
      title: input.title,
      description: input.description,
      completed: input.completed ?? existing.completed,
      priority: input.priority ?? existing.priority,
      updatedAt: new Date().toISOString(),
    };
    return tasksStore.update(id, updated);
  },

  deleteTask(id, user) {
    const existing = this.getTaskById(id);
    assertCanMutate(existing, user);
    return tasksStore.remove(id);
  },
};
