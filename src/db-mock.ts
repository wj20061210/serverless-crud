import { User } from './types';

let users: User[] = [
  {
    id: '1',
    name: '张三',
    email: 'zhangsan@example.com',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: '2',
    name: '李四',
    email: 'lisi@example.com',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: '3',
    name: '王五',
    email: 'wangwu@example.com',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

export class MockDatabaseService {
  async getUsers(): Promise<User[]> {
    await new Promise(resolve => setTimeout(resolve, 50 + Math.random() * 100));
    return [...users];
  }

  async getUserById(id: string): Promise<User | null> {
    await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * 50));
    return users.find(u => u.id === id) || null;
  }

  async createUser(data: { name: string; email: string }): Promise<User> {
    await new Promise(resolve => setTimeout(resolve, 40 + Math.random() * 60));
    const user: User = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    users.push(user);
    return user;
  }

  async updateUser(id: string, data: { name?: string; email?: string }): Promise<User | null> {
    await new Promise(resolve => setTimeout(resolve, 40 + Math.random() * 60));
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return null;
    
    users[index] = {
      ...users[index],
      ...data,
      updated_at: new Date().toISOString()
    };
    return users[index];
  }

  async deleteUser(id: string): Promise<boolean> {
    await new Promise(resolve => setTimeout(resolve, 30 + Math.random() * 50));
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return false;
    users.splice(index, 1);
    return true;
  }
}
