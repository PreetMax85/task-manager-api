import { randomUUID } from 'node:crypto';
import { tasksStore } from './tasksStore.js';
import { usersStore } from './usersStore.js';
import { hashPassword } from '../utils/password.js';

export async function seedStore() {
  if (usersStore.findByEmail('demo@osumare.test')) return;

  const now = new Date();
  const demoUser = usersStore.create({
    id: randomUUID(),
    name: 'Demo User',
    email: 'demo@osumare.test',
    role: 'user',
    passwordHash: await hashPassword('DemoPass123!'),
    createdAt: now.toISOString(),
  });

  const adminUser = usersStore.create({
    id: randomUUID(),
    name: 'Admin User',
    email: 'admin@osumare.test',
    role: 'admin',
    passwordHash: await hashPassword('AdminPass123!'),
    createdAt: now.toISOString(),
  });

  const sampleTasks = [
    {
      title: 'Design REST API endpoints',
      description: 'Define CRUD contracts, status codes, and validation rules for tasks.',
      completed: true,
      priority: 'high',
      ownerId: demoUser.id,
      offsetMs: -3600_000 * 3,
    },
    {
      title: 'Add filtering, sorting, and pagination',
      description: 'Support query parameters on GET /tasks with semantic priority sorting.',
      completed: true,
      priority: 'medium',
      ownerId: demoUser.id,
      offsetMs: -3600_000 * 2,
    },
    {
      title: 'Review JWT ownership checks',
      description: 'Verify only task owners or admins can update or delete tasks.',
      completed: false,
      priority: 'high',
      ownerId: adminUser.id,
      offsetMs: -3600_000,
    },
    {
      title: 'Publish Postman collection',
      description: 'Export runnable collection with automated bearer token capture.',
      completed: false,
      priority: 'low',
      ownerId: demoUser.id,
      offsetMs: 0,
    },
  ];

  for (const item of sampleTasks) {
    const timestamp = new Date(now.getTime() + item.offsetMs).toISOString();
    tasksStore.create({
      id: randomUUID(),
      title: item.title,
      description: item.description,
      completed: item.completed,
      priority: item.priority,
      ownerId: item.ownerId,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }
}
