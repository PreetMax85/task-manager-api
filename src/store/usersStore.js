const users = new Map();
const emailIndex = new Map();

export const usersStore = {
  findById(id) {
    const user = users.get(id);
    return user ? { ...user } : null;
  },

  findByEmail(email) {
    const id = emailIndex.get(email.toLowerCase());
    return id ? this.findById(id) : null;
  },

  create(user) {
    const record = { ...user, email: user.email.toLowerCase() };
    users.set(record.id, record);
    emailIndex.set(record.email, record.id);
    return { ...record };
  },

  clear() {
    users.clear();
    emailIndex.clear();
  },
};
