import { Env, User } from './types';

export class DatabaseService {
  private supabaseUrl: string;
  private supabaseKey: string;

  constructor(env: Env) {
    this.supabaseUrl = env.SUPABASE_URL;
    this.supabaseKey = env.SUPABASE_ANON_KEY;
  }

  private async fetchFromSupabase(endpoint: string, options: RequestInit = {}): Promise<any> {
    const url = `${this.supabaseUrl}/rest/v1/${endpoint}`;
    
    const headers: Record<string, string> = {
      'apikey': this.supabaseKey,
      'Authorization': `Bearer ${this.supabaseKey}`,
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>
    };

    const response = await fetch(url, {
      ...options,
      headers
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Supabase API error: ${response.status} - ${errorText}`);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    }
    
    return null;
  }

  async getUsers(): Promise<User[]> {
    return await this.fetchFromSupabase('users?select=*&order=created_at.desc');
  }

  async getUserById(id: string): Promise<User | null> {
    const users = await this.fetchFromSupabase(`users?id=eq.${id}&select=*`);
    return users && users.length > 0 ? users[0] : null;
  }

  async createUser(data: { name: string; email: string }): Promise<User> {
    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      name: data.name,
      email: data.email,
      created_at: now,
      updated_at: now
    };

    const result = await this.fetchFromSupabase('users', {
      method: 'POST',
      body: JSON.stringify(user),
      headers: {
        'Prefer': 'return=representation'
      }
    });

    return result && result.length > 0 ? result[0] : user;
  }

  async updateUser(id: string, data: { name?: string; email?: string }): Promise<User | null> {
    const updateData = {
      ...data,
      updated_at: new Date().toISOString()
    };

    const result = await this.fetchFromSupabase(`users?id=eq.${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updateData),
      headers: {
        'Prefer': 'return=representation'
      }
    });

    return result && result.length > 0 ? result[0] : null;
  }

  async deleteUser(id: string): Promise<boolean> {
    await this.fetchFromSupabase(`users?id=eq.${id}`, {
      method: 'DELETE'
    });
    return true;
  }
}
