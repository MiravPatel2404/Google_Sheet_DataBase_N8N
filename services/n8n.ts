import { Task } from '../types';

export class N8nService {
  private baseUrl: string;

  constructor(baseUrl: string) {
    // Ensure no trailing slash for consistent path building
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  /**
   * Helper to handle fetch requests including n8n's tendency 
   * to return plain text "Success" instead of JSON.
   */
  private async request<T>(endpoint: string, method: string, body?: any): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    
    console.log(`[API] ${method} ${url}`, body);

    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        throw new Error(`N8n Error (${response.status}): ${response.statusText}`);
      }

      const text = await response.text();
      
      // Attempt to parse JSON
      try {
        if (!text) return {} as T; // Handle empty responses
        return JSON.parse(text) as T;
      } catch (e) {
        // If parsing fails, checks if it's a simple text success message
        if (text.toLowerCase().includes('success') || text.toLowerCase().includes('ok')) {
          return { message: 'Success' } as unknown as T;
        }
        throw new Error(`Invalid Response: ${text.substring(0, 50)}...`);
      }
    } catch (error) {
      console.error("API Request Failed:", error);
      throw error;
    }
  }

  async listTasks(id?: string): Promise<Task[]> {
    // GET /list or GET /list?id=123
    const path = id ? `/list?id=${encodeURIComponent(id)}` : '/list';
    return this.request<Task[]>(path, 'GET');
  }

  async addTask(task: Task): Promise<Task> {
    // POST /add
    // n8n returns the added row
    return this.request<Task>('/add', 'POST', task);
  }

  async updateTask(id: string, task: Partial<Task>): Promise<any> {
    // PUT /update?id=123
    // Body contains fields to update
    return this.request(`/update?id=${encodeURIComponent(id)}`, 'PUT', task);
  }

  async deleteTask(id: string): Promise<any> {
    // DELETE /delete?id=123
    return this.request(`/delete?id=${encodeURIComponent(id)}`, 'DELETE');
  }
}