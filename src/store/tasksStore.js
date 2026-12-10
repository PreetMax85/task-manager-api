const tasks = new Map();

export const tasksStore = {
  findAll() {
    return Array.from(tasks.values(), (task) => ({ ...task }));
  },

  findById(id) {
    const task = tasks.get(id);
    return task ? { ...task } : null;
  },

  create(task) {
    const record = { ...task };
    tasks.set(record.id, record);
    return { ...record };
  },

  update(id, updatedTask) {
    if (!tasks.has(id)) return null;
    const record = { ...updatedTask };
    tasks.set(id, record);
    return { ...record };
  },

  remove(id) {
    const existing = tasks.get(id);
    if (!existing) return null;
    tasks.delete(id);
    return { ...existing };
  },

  clear() {
    tasks.clear();
  },
};
