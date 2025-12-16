import React, { useState, useEffect, useMemo } from 'react';
import { N8nService } from './services/n8n';
import { Task } from './types';
import { ConfigScreen } from './components/ConfigScreen';
import { TaskModal } from './components/TaskModal';
import { 
  RefreshCw, 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  LogOut,
  AlertTriangle
} from 'lucide-react';

const App: React.FC = () => {
  // --- Configuration Management ---
  const [baseUrl, setBaseUrl] = useState<string>('');
  
  // Try to load config on mount
  useEffect(() => {
    let envUrl = '';

    // 1. Try Vite standard (import.meta.env)
    try {
      // @ts-ignore
      if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) {
        // @ts-ignore
        envUrl = import.meta.env.VITE_API_BASE_URL;
      }
    } catch (e) {
      console.debug('Vite env detection failed', e);
    }

    // 2. Try process.env (Node/CRA/Webpack fallback)
    if (!envUrl) {
      try {
        if (typeof process !== 'undefined' && process.env) {
          envUrl = process.env.VITE_API_BASE_URL || '';
        }
      } catch (e) {
        console.debug('Process env detection failed', e);
      }
    }

    if (envUrl) {
      console.log('Loaded API URL from environment:', envUrl);
      setBaseUrl(envUrl);
    } else {
      // 3. Try LocalStorage (Fallback if env var is missing)
      const localUrl = localStorage.getItem('n8n_url');
      if (localUrl) setBaseUrl(localUrl);
    }
  }, []);

  const handleSaveConfig = (url: string) => {
    localStorage.setItem('n8n_url', url);
    setBaseUrl(url);
  };

  const handleResetConfig = () => {
    localStorage.removeItem('n8n_url');
    setBaseUrl(''); // This will trigger the ConfigScreen
  };

  // --- App State ---
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchId, setSearchId] = useState('');
  
  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [selectedTask, setSelectedTask] = useState<Task | undefined>(undefined);

  // Service Instance
  const api = useMemo(() => baseUrl ? new N8nService(baseUrl) : null, [baseUrl]);

  // --- Actions ---

  // Normalize whatever the API returns into an array of tasks
  const normalizeTasks = (data: any): Task[] => {
    if (!data) return [];
    console.log(data);
    // If it's already an array of tasks
    if (Array.isArray(data)) {
      return data;
    }

    // If backend wraps tasks in a property like "data", "result", or "rows"
    if (typeof data === 'object') {
      const possibleKeys = ['data', 'result', 'rows', 'tasks'];
      for (const key of possibleKeys) {
        if (Array.isArray((data as any)[key])) {
          return (data as any)[key] as Task[];
        }
      }

      // Fallback: first array-valued property
      const firstArray = Object.values(data).find((v) => Array.isArray(v));
      if (firstArray) {
        return firstArray as Task[];
      }
    }

    // Fallback: treat single object as a single task
    return [data as Task];
  };

  const fetchTasks = async (id?: string) => {
    if (!api) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.listTasks(id);
      const taskList = normalizeTasks(data);
      setTasks(taskList);
      if (id && taskList.length === 0) setError(`No task found with ID: ${id}`);
    } catch (err: any) {
      setError(err.message || "Failed to fetch data");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!api || !confirm(`Delete task ${id}?`)) return;
    setLoading(true);
    try {
      await api.deleteTask(id);
      // Remove from UI immediately (Optimistic)
      setTasks(prev => prev.filter(t => t.TaskID !== id));
    } catch (err: any) {
      alert("Failed to delete: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTask = async (task: Task) => {
    if (!api) return;
    
    if (modalMode === 'add') {
      const created = await api.addTask(task);
      setTasks(prev => [...prev, created]);
    } else {
      await api.updateTask(task.TaskID, task);
      setTasks(prev => prev.map(t => t.TaskID === task.TaskID ? task : t));
    }
  };

  // --- Render ---

  // 1. If no config, show Config Screen
  if (!baseUrl) {
    return <ConfigScreen onSave={handleSaveConfig} />;
  }

  // 2. Main App Interface
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <RefreshCw size={20} />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-blue-500">
              n8n Task Manager
            </h1>
          </div>
          
          <button 
            onClick={handleResetConfig}
            className="text-sm text-slate-400 hover:text-slate-600 flex items-center gap-1 transition-colors"
            title="Disconnect & Change URL"
          >
            <LogOut size={16} />
            Disconnect
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center mb-8">
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1 md:flex-none">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Find by Task ID..."
                className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full md:w-64 outline-none"
                value={searchId}
                onChange={e => setSearchId(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    const normalizedId = searchId.trim();
                    fetchTasks(normalizedId || undefined); // avoid passing empty id which can limit results
                  }
                }}
              />
            </div>
            <button 
              onClick={() => {
                const normalizedId = searchId.trim();
                fetchTasks(normalizedId || undefined);
              }}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-medium transition-colors"
            >
              Search
            </button>
          </div>

          <div className="flex gap-2 w-full md:w-auto justify-end">
            <button 
              onClick={() => fetchTasks()}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg font-medium transition-colors"
            >
              <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
              Reload List
            </button>
            <button 
              onClick={() => {
                setModalMode('add');
                setSelectedTask(undefined);
                setModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium shadow-sm transition-colors"
            >
              <Plus size={18} />
              New Task
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3 text-red-700">
            <AlertTriangle size={20} />
            {error}
          </div>
        )}

        {/* Data Table */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold tracking-wider">
                  <th className="px-6 py-4">Task ID</th>
                  <th className="px-6 py-4">Project</th>
                  <th className="px-6 py-4">Task Name</th>
                  <th className="px-6 py-4">Assignee</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      {loading ? "Loading data..." : "No tasks found. Click 'Reload List' or add a new task."}
                    </td>
                  </tr>
                ) : (
                  tasks.map((task) => (
                    <tr key={task.TaskID} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4 font-mono text-sm text-slate-600">{task.TaskID}</td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-700">{task.ProjectID}</td>
                      <td className="px-6 py-4 text-sm text-slate-900">{task.TaskName}</td>
                      <td className="px-6 py-4 text-sm text-slate-500">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                          {task.AssignedTo}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge status={task.Status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => {
                              setSelectedTask(task);
                              setModalMode('edit');
                              setModalOpen(true);
                            }}
                            className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                            title="Edit"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button 
                            onClick={() => handleDelete(task.TaskID)}
                            className="p-1.5 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <TaskModal 
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTask}
        mode={modalMode}
        initialData={selectedTask}
      />
    </div>
  );
};

// Simple helper component for status colors
const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    'Completed': 'bg-green-100 text-green-700 border-green-200',
    'In Progress': 'bg-blue-100 text-blue-700 border-blue-200',
    'Pending': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  };
  
  const defaultStyle = 'bg-slate-100 text-slate-600 border-slate-200';
  
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${styles[status] || defaultStyle}`}>
      {status}
    </span>
  );
};

export default App;