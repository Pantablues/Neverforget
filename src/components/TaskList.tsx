'use client';

import { format, isSameDay, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { Trash2, CheckCircle2, Circle, Paperclip, Download, X, Eye, Clock } from 'lucide-react';
import { useTaskStore, Task, Attachment } from '@/store/useTaskStore';
import { cn, formatFileSize } from '@/lib/utils';
import { useState } from 'react';

interface TaskListProps {
  selectedDate: Date;
  taskFilter: 'all' | 'pending' | 'completed';
  showAllTasks?: boolean;
}

const TASK_TYPES = {
  work: { label: '工作', color: 'bg-blue-500' },
  personal: { label: '生活', color: 'bg-green-500' },
  important: { label: '重要', color: 'bg-red-500' },
  other: { label: '其他', color: 'bg-gray-500' },
} as const;

export function TaskList({ selectedDate, taskFilter, showAllTasks }: TaskListProps) {
  const { tasks, toggleTask, deleteTask } = useTaskStore();
  const [previewFile, setPreviewFile] = useState<Attachment | null>(null);

  const filteredTasks = tasks
    .filter((task) => {
      if (taskFilter === 'pending') {
        return !task.completed;
      }
      if (taskFilter === 'completed') {
        return task.completed;
      }
      return true; // 'all' filter
    })
    .filter((task) => showAllTasks ? true : isSameDay(parseISO(task.date), selectedDate))
    .sort((a, b) => {
      if (showAllTasks) {
        return b.createdAt - a.createdAt; // Sort by creation time descending for history
      }

      const dateA = parseISO(a.date);
      const dateB = parseISO(b.date);
      const diffA = Math.abs(dateA.getTime() - selectedDate.getTime());
      const diffB = Math.abs(dateB.getTime() - selectedDate.getTime());

      if (diffA !== diffB) {
        return diffA - diffB;
      }
      return (a.time || '').localeCompare(b.time || '');
    });

  const handleDownload = (file: Attachment) => {
    const link = document.createElement('a');
    link.href = file.data;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <span className="w-1 h-5 bg-blue-500 rounded-full" />
          {showAllTasks ? '所有任务' : `${format(selectedDate, 'yyyy年 MM月dd日')} 的任务`}
        </h3>
        <span className="text-sm text-zinc-500 dark:text-zinc-400">
          共 {filteredTasks.length} 项
        </span>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-12 text-center">
          <p className="text-zinc-400 dark:text-zinc-500">今天没有任务，点击右侧添加一个吧！</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className={cn(
                "group relative bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-5 transition-all duration-300 hover:shadow-xl hover:border-blue-500/30 dark:hover:border-blue-500/20",
                task.completed && "opacity-60 grayscale-[0.3]"
              )}
            >
              <div className="flex items-start gap-4">
                <button
                  onClick={() => toggleTask(task.id)}
                  className={cn(
                    "mt-1.5 p-0.5 rounded-full transition-all duration-300 flex-shrink-0",
                    task.completed 
                      ? "text-blue-500 bg-blue-50 dark:bg-blue-900/20" 
                      : "text-zinc-300 dark:text-zinc-600 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/10"
                  )}
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </button>

                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {showAllTasks && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[11px] font-bold tracking-tight uppercase border border-zinc-200 dark:border-zinc-700">
                        {format(parseISO(task.date), 'yyyy-MM-dd', { locale: zhCN })}
                      </span>
                    )}
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-[11px] font-bold border border-blue-100/50 dark:border-blue-800/50">
                      <Clock className="w-3 h-3" />
                      {task.time || '全天'}
                    </div>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[11px] font-bold text-white shadow-sm",
                      TASK_TYPES[task.type].color
                    )}>
                      {TASK_TYPES[task.type].label}
                    </span>
                  </div>
                  
                  <p className={cn(
                    "text-zinc-900 dark:text-zinc-100 whitespace-pre-wrap leading-relaxed font-medium transition-all duration-300",
                    task.completed && "line-through text-zinc-500"
                  )}>
                    {task.content}
                  </p>

                  {task.attachments.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      {task.attachments.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center gap-2 px-2.5 py-1 bg-zinc-50 dark:bg-zinc-800/80 rounded-lg text-[11px] border border-zinc-100 dark:border-zinc-700 hover:border-zinc-300 dark:hover:border-zinc-600 transition-colors"
                        >
                          <Paperclip className="w-3 h-3 text-zinc-400" />
                          <span className="max-w-[120px] truncate text-zinc-600 dark:text-zinc-300 font-medium">
                            {file.name}
                          </span>
                          <div className="flex items-center gap-1.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {file.type.startsWith('image/') && (
                              <button
                                onClick={() => setPreviewFile(file)}
                                className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md transition-colors"
                                title="预览"
                              >
                                <Eye className="w-3.5 h-3.5 text-zinc-500" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDownload(file)}
                              className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-md transition-colors"
                              title="下载"
                            >
                              <Download className="w-3.5 h-3.5 text-zinc-500" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => deleteTask(task.id)}
                  className="flex-shrink-0 opacity-0 group-hover:opacity-100 p-2 text-zinc-400 hover:text-red-500 transition-all duration-300 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 translate-x-2 group-hover:translate-x-0"
                  title="删除任务"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image Preview Modal */}
      {previewFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative max-w-4xl w-full bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
              <h4 className="font-medium text-zinc-900 dark:text-zinc-100 truncate pr-8">
                {previewFile.name}
              </h4>
              <button
                onClick={() => setPreviewFile(null)}
                className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex justify-center bg-zinc-50 dark:bg-zinc-950">
              <img
                src={previewFile.data}
                alt={previewFile.name}
                className="max-h-[70vh] object-contain rounded-lg"
              />
            </div>
            <div className="p-4 flex justify-end gap-3 bg-white dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-sm text-zinc-500 mr-auto flex items-center gap-2">
                {previewFile.type} · {formatFileSize(previewFile.size)}
              </span>
              <button
                onClick={() => handleDownload(previewFile)}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
              >
                <Download className="w-4 h-4" />
                下载
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
