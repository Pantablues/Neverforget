'use client';

import { useState, useRef } from 'react';
import { format } from 'date-fns';
import { Paperclip, X, Plus, Clock, Tag, Link as LinkIcon } from 'lucide-react';
import { useTaskStore, Task, Attachment } from '@/store/useTaskStore';
import { cn, formatFileSize } from '@/lib/utils';

interface TaskFormProps {
  selectedDate: Date;
  onClose?: () => void;
  initialTimeMode?: 'current' | 'manual';
}

const TASK_TYPES = [
  { value: 'work', label: '💼 工作', color: 'bg-blue-500' },
  { value: 'personal', label: '🌿 生活', color: 'bg-green-500' },
  { value: 'important', label: '🔥 重要', color: 'bg-red-500' },
  { value: 'study', label: '📚 学习', color: 'bg-purple-500' },
  { value: 'health', label: '🏃 健康', color: 'bg-orange-500' },
  { value: 'creative', label: '🎨 创意', color: 'bg-pink-500' },
  { value: 'social', label: '👥 社交', color: 'bg-cyan-500' },
  { value: 'other', label: '✨ 其他', color: 'bg-gray-500' },
] as const;

export function TaskForm({ selectedDate, onClose, initialTimeMode }: TaskFormProps) {
  const addTask = useTaskStore((state) => state.addTask);
  const [content, setContent] = useState('');
  const [taskDate, setTaskDate] = useState(selectedDate);
  const [time, setTime] = useState(
    initialTimeMode === 'current' ? format(new Date(), 'HH:mm') : ''
  );
  const [type, setType] = useState<Task['type']>('work');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [url, setUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newAttachments: Attachment[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const reader = new FileReader();
      
      const fileData = await new Promise<string>((resolve) => {
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      });

      newAttachments.push({
        id: crypto.randomUUID(),
        name: file.name,
        type: file.type,
        size: file.size,
        data: fileData,
      });
    }
    setAttachments([...attachments, ...newAttachments]);
  };

  const removeAttachment = (id: string) => {
    setAttachments(attachments.filter((a) => a.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    addTask({
      content,
      date: format(taskDate, 'yyyy-MM-dd'),
      time,
      type,
      attachments,
      url: url || undefined,
    });

    setContent('');
    setAttachments([]);
    setUrl('');
    onClose?.();
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
      <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-500" />
          新建任务
        </h3>
        {onClose && (
          <button type="button" onClick={onClose} className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-4 space-y-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="输入任务内容..."
          className="w-full min-h-[100px] bg-transparent resize-none outline-none text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400"
          autoFocus
        />

        <div className="flex flex-wrap gap-3 items-center">
          <div className="group relative">
            <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-sm shadow-sm transition-all group-focus-within:ring-2 ring-blue-500/50">
              <input
                type="date"
                value={format(taskDate, 'yyyy-MM-dd')}
                onChange={(e) => setTaskDate(new Date(e.target.value))}
                className="bg-transparent outline-none text-zinc-700 dark:text-zinc-300 w-28 cursor-pointer"
              />
            </div>
          </div>
          <div className="group relative">
            <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-sm shadow-sm transition-all group-focus-within:ring-2 ring-blue-500/50">
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="bg-transparent outline-none text-zinc-700 dark:text-zinc-300 w-20 cursor-pointer"
              />
            </div>
          </div>

          <div className="group relative">
            <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-sm shadow-sm transition-all group-focus-within:ring-2 ring-blue-500/50">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="bg-transparent outline-none text-zinc-700 dark:text-zinc-300 cursor-pointer appearance-none w-full"
              >
                {TASK_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="group relative">
            <div className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-sm shadow-sm transition-all group-focus-within:ring-2 ring-blue-500/50">
              <LinkIcon className="w-4 h-4 text-zinc-400 group-focus-within:text-blue-500 transition-colors" />
              <input
                type="url"
                placeholder="添加网址链接..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="bg-transparent outline-none text-zinc-700 dark:text-zinc-300 w-28 cursor-text"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-3 py-2 bg-zinc-50 dark:bg-zinc-800 rounded-lg text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors shadow-sm hover:text-blue-500 dark:hover:text-blue-400"
          >
            <Paperclip className="w-4 h-4" />
            <span>附件</span>
          </button>
          <input
            type="file"
            multiple
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {url && (
          <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-sm text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800">
            <LinkIcon className="w-4 h-4" />
            <span className="truncate max-w-[200px]">{url}</span>
            <button
              type="button"
              onClick={() => setUrl('')}
              className="hover:text-blue-900 dark:hover:text-blue-100 ml-auto"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        )}

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {attachments.map((file) => (
              <div
                key={file.id}
                className="flex items-center gap-2 px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded-md text-xs border border-blue-100 dark:border-blue-800"
              >
                <span className="max-w-[150px] truncate">{file.name}</span>
                <span className="opacity-50 text-[10px]">{formatFileSize(file.size)}</span>
                <button
                  type="button"
                  onClick={() => removeAttachment(file.id)}
                  className="hover:text-blue-900 dark:hover:text-blue-100"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 flex justify-end">
        <button
          type="submit"
          disabled={!content.trim()}
          className="px-4 py-2 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
        >
          保存任务
        </button>
      </div>
    </form>
  );
}
