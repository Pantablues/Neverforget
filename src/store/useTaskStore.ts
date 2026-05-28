import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';

// Custom storage for IndexedDB using idb-keyval
const storage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

export interface Attachment {
  id: string;
  name: string;
  type: string;
  size: number;
  data: string; // Base64 string for simplicity in storage
}

export interface Task {
  id: string;
  content: string;
  date: string; // ISO date string (YYYY-MM-DD)
  time?: string; // HH:mm
  type: 'work' | 'personal' | 'important' | 'other';
  attachments: Attachment[];
  url?: string;
  completed: boolean;
  createdAt: number;
}

interface TaskState {
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>) => void;
  updateTask: (id: string, task: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  apiKeyConfig: {
    provider: 'openai' | 'claude' | 'gemini' | 'deepseek' | 'moonshot' | 'zhipu' | 'qwen' | 'custom';
    apiKey: string;
  };
  setApiKeyConfig: (config: { provider?: TaskState['apiKeyConfig']['provider']; apiKey?: string }) => void;
  importData: (jsonData: string) => boolean;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set) => ({
      tasks: [],
      isDarkMode: false,
      apiKeyConfig: {
        provider: 'openai',
        apiKey: '',
      },
      addTask: (task) =>
        set((state) => ({
          tasks: [
            ...state.tasks,
            {
              ...task,
              id: crypto.randomUUID(),
              completed: false,
              createdAt: Date.now(),
            },
          ],
        })),
      updateTask: (id, updatedTask) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, ...updatedTask } : task
          ),
        })),
      deleteTask: (id) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        })),
      toggleTask: (id) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id ? { ...task, completed: !task.completed } : task
          ),
        })),
      toggleDarkMode: () =>
        set((state) => ({ isDarkMode: !state.isDarkMode })),
      setApiKeyConfig: (config) =>
        set((state) => ({
          apiKeyConfig: {
            ...state.apiKeyConfig,
            ...config,
          },
        })),

      importData: (jsonData: string) => {
        try {
          const data = JSON.parse(jsonData);
          if (!data.tasks || !Array.isArray(data.tasks)) {
            return false;
          }
          set({
            tasks: data.tasks,
            isDarkMode: data.isDarkMode ?? false,
            apiKeyConfig: data.apiKeyConfig ?? { provider: 'openai', apiKey: '' },
          });
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'memo-storage',
      storage: createJSONStorage(() => storage as any),
    }
  )
);
