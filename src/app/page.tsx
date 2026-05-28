'use client';

import { useState, useEffect } from 'react';
import { Calendar } from '@/components/Calendar';
import { TaskList } from '@/components/TaskList';
import { TaskForm } from '@/components/TaskForm';
import { AITaskInput } from '@/components/AITaskInput';
import { SettingsModal } from '@/components/SettingsModal';
import { SummaryModal } from '@/components/SummaryModal';
import { useTaskStore } from '@/store/useTaskStore';
import confetti from 'canvas-confetti';
import { format, isSameDay, isPast, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { 
  CheckCircle2, 
  Circle, 
  Clock, 
  Layout, 
  Settings, 
  Plus,
  Calendar as CalendarIcon,
  Sun,
  Moon,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Home() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState<'month' | 'week'>('month');
  const [addTaskMode, setAddTaskMode] = useState<'none' | 'current_time' | 'manual_time'>('none');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [summaryConfig, setSummaryConfig] = useState<{ isOpen: boolean; type: 'week' | 'month' }>({
    isOpen: false,
    type: 'week'
  });
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [displayMode, setDisplayMode] = useState<'calendar' | 'history'>('calendar');
  const [overloadDate, setOverloadDate] = useState<string | null>(null);
  const [showSummaryOptions, setShowSummaryOptions] = useState(false);

  const { tasks, isDarkMode, toggleDarkMode } = useTaskStore();

  // Handle dark mode class directly in page for immediate response
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Check for task overload (> 5 tasks on any day)
  useEffect(() => {
    const taskCounts: Record<string, number> = {};
    tasks.forEach(task => {
      taskCounts[task.date] = (taskCounts[task.date] || 0) + 1;
    });

    for (const [date, count] of Object.entries(taskCounts)) {
      if (count > 5) {
        // Only notify if not already notified in this session (simplified)
        // You could use a separate store to track notified dates if needed
        const formattedDate = format(parseISO(date), 'MM月dd日', { locale: zhCN });
        setOverloadDate(formattedDate);
        break; // Show one at a time
      }
    }
  }, [tasks.length]);

  // Fireworks effect when all tasks of selected date are completed
  useEffect(() => {
    const tasksForSelectedDate = tasks.filter(t => isSameDay(new Date(t.date), selectedDate));
    if (tasksForSelectedDate.length > 0 && tasksForSelectedDate.every(t => t.completed)) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b'],
      });
    }
  }, [tasks, selectedDate]);

  const handleToggleTheme = (event: React.MouseEvent) => {
    if (!(document as any).startViewTransition) {
      toggleDarkMode();
      return;
    }

    const x = event.clientX;
    const y = event.clientY;
    const endRadius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y)
    );

    const transition = (document as any).startViewTransition(async () => {
      toggleDarkMode();
      document.documentElement.classList.toggle('dark');
    });

    transition.ready.then(() => {
      const isCurrentlyDark = document.documentElement.classList.contains('dark');
      const clipPath = [
        `circle(0px at ${x}px ${y}px)`,
        `circle(${endRadius}px at ${x}px ${y}px)`,
      ];

      document.documentElement.animate(
        {
          clipPath: isCurrentlyDark ? clipPath : [...clipPath].reverse(),
        },
        {
          duration: 400,
          easing: 'ease-in-out',
          pseudoElement: isCurrentlyDark
            ? '::view-transition-new(root)'
            : '::view-transition-old(root)',
        }
      );
    });
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const pendingCount = tasks.length - completedCount;

  // Calculate cumulative days (days since the first task date)
  const earliestDate = tasks.length > 0 
    ? Math.min(...tasks.map(t => new Date(t.date).getTime()))
    : Date.now();
  const cumulativeDays = Math.max(1, Math.ceil((Date.now() - earliestDate) / (1000 * 60 * 60 * 24)));

  // Get current season based on date
  const getSeason = () => {
    const month = new Date().getMonth();
    if (month >= 2 && month <= 4) return 'spring'; // March-May
    if (month >= 5 && month <= 7) return 'summer'; // June-August
    if (month >= 8 && month <= 10) return 'autumn'; // September-November
    return 'winter'; // December-February
  };

  const season = getSeason();

  const getSeasonBackground = () => {
    return 'bg-gray-100 dark:bg-zinc-900';
  };

  const getSeasonShadow = () => {
    return '';
  };

  return (
    <div className={`min-h-screen ${getSeasonBackground()} text-zinc-900 dark:text-zinc-100 font-sans ${getSeasonShadow()}`}>
      {/* Header */}
      <header className="fixed top-4 left-4 right-4 h-16 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-md rounded-xl border border-zinc-200 dark:border-zinc-800 z-40 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">备忘录</h1>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={handleToggleTheme}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-zinc-500"
            title={isDarkMode ? '切换到浅色模式' : '切换到深色模式'}
          >
            {isDarkMode ? (
              <Moon className="w-5 h-5 text-blue-400" />
            ) : (
              <Sun className="w-5 h-5" />
            )}
          </button>
          <div className="w-px h-6 bg-zinc-200 dark:bg-zinc-800" />
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-zinc-500"
            title="设置"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />

      <div className="flex pt-24 min-h-screen px-4 pb-4">
        {/* Sidebar */}
        <aside className="w-64 fixed left-4 top-24 bottom-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 hidden lg:block">
          <div className="space-y-8">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider px-2">
                总览
              </p>
              <div className="space-y-1">
                <button
                  onClick={() => setDisplayMode('calendar')}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300",
                    displayMode === 'calendar'
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20 translate-x-1"
                      : "text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
                  )}
                >
                  <Layout className={cn("w-4 h-4 transition-transform", displayMode === 'calendar' && "scale-110")} />
                  仪表盘
                </button>
                <button
                  onClick={() => setDisplayMode('history')}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300",
                    displayMode === 'history'
                      ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20 translate-x-1"
                      : "text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-900 dark:hover:text-zinc-100"
                  )}
                >
                  <Clock className={cn("w-4 h-4 transition-transform", displayMode === 'history' && "scale-110")} />
                  历史记录
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider px-2">
                统计数据
              </p>
              <div className="grid grid-cols-1 gap-3 px-2">
                <button
                  onClick={() => setTaskFilter('pending')}
                  className={cn(
                    "relative p-4 rounded-xl border transition-all duration-300 group overflow-hidden",
                    taskFilter === 'pending'
                      ? "bg-white dark:bg-zinc-900 border-blue-500 ring-2 ring-blue-500/10 shadow-lg shadow-blue-500/5"
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-md"
                  )}
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                        <Circle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                        taskFilter === 'pending' 
                          ? "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                      )}>
                        进行中
                      </span>
                    </div>
                    <div className="space-y-0.5 text-left">
                      <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">待办事项</p>
                      <p className="text-3xl font-black tracking-tight">{pendingCount}</p>
                    </div>
                  </div>
                  {taskFilter === 'pending' && (
                    <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/5 -mr-8 -mt-8 rounded-full blur-2xl" />
                  )}
                </button>

                <button
                  onClick={() => setTaskFilter('completed')}
                  className={cn(
                    "relative p-4 rounded-xl border transition-all duration-300 group overflow-hidden",
                    taskFilter === 'completed'
                      ? "bg-white dark:bg-zinc-900 border-green-500 ring-2 ring-green-500/10 shadow-lg shadow-green-500/5"
                      : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:border-zinc-300 dark:hover:border-zinc-700 hover:shadow-md"
                  )}
                >
                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                        <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                        taskFilter === 'completed' 
                          ? "bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                      )}>
                        已完成
                      </span>
                    </div>
                    <div className="space-y-0.5 text-left">
                      <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">已完成任务</p>
                      <p className="text-3xl font-black tracking-tight">{completedCount}</p>
                    </div>
                  </div>
                  {taskFilter === 'completed' && (
                    <div className="absolute top-0 right-0 w-16 h-16 bg-green-500/5 -mr-8 -mt-8 rounded-full blur-2xl" />
                  )}
                </button>

                {/* AI Analysis Block */}
                <div className="relative group">
                  {!showSummaryOptions ? (
                    <button
                      onClick={() => setShowSummaryOptions(true)}
                      className="w-full relative p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all duration-300 group overflow-hidden hover:border-purple-300 dark:hover:border-purple-700 hover:shadow-md"
                    >
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-2">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                            <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                          </div>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                            AI 解析
                          </span>
                        </div>
                        <div className="space-y-0.5 text-left">
                          <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">努力天数</p>
                          <div className="flex items-baseline gap-1">
                            <p className="text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600">{cumulativeDays}</p>
                            <span className="text-sm font-medium text-zinc-400">天</span>
                          </div>
                        </div>
                      </div>
                    </button>
                  ) : (
                    <div className="space-y-2 animate-in slide-in-from-right-4 duration-300">
                      <div className="flex items-center justify-between px-2 mb-1">
                        <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">选择时光总结</span>
                        <button 
                          onClick={() => setShowSummaryOptions(false)}
                          className="text-[10px] font-bold text-purple-600 hover:underline"
                        >
                          返回
                        </button>
                      </div>
                      <button
                        onClick={() => {
                          setSummaryConfig({ isOpen: true, type: 'week' });
                          setShowSummaryOptions(false);
                        }}
                        className="w-full relative px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all duration-300 group overflow-hidden hover:shadow-lg hover:border-purple-500/50 hover:-translate-y-1"
                      >
                        <div className="relative z-10 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
                            <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                          </div>
                          <div className="text-left flex-1 min-w-0">
                            <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">周总结</p>
                            <p className="text-[9px] text-zinc-400 truncate">回顾努力的痕迹</p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          setSummaryConfig({ isOpen: true, type: 'month' });
                          setShowSummaryOptions(false);
                        }}
                        className="w-full relative px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 transition-all duration-300 group overflow-hidden hover:shadow-lg hover:border-blue-500/50 hover:-translate-y-1"
                      >
                        <div className="relative z-10 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                            <Layout className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="text-left flex-1 min-w-0">
                            <p className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">月总结</p>
                            <p className="text-[9px] text-zinc-400 truncate">见证披荆斩棘的成长</p>
                          </div>
                        </div>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Overload Notification Modal */}
        {overloadDate && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
            <div className="relative w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-8 text-center overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-orange-400 to-red-500" />
              <div className="w-16 h-16 rounded-full bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-8 h-8 text-orange-600 dark:text-orange-400" />
              </div>
              <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">劳逸结合哦</h3>
              <p className="text-zinc-500 dark:text-zinc-400 mb-8 leading-relaxed">
                {overloadDate} 的任务数有点多哦！<br />
                虽然在光中行走，也别忘了停下脚步歇歇。
              </p>
              <button
                onClick={() => setOverloadDate(null)}
                className="w-full py-4 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl font-bold shadow-lg transition-all active:scale-95 hover:shadow-xl"
              >
                知道啦！
              </button>
            </div>
          </div>
        )}

        <SummaryModal 
          isOpen={summaryConfig.isOpen} 
          onClose={() => setSummaryConfig({ ...summaryConfig, isOpen: false })} 
          type={summaryConfig.type} 
        />

        {/* Main Content */}
        <main className="flex-1 lg:ml-72 max-w-7xl w-full h-[calc(100vh-7rem)] overflow-hidden">
          {displayMode === 'calendar' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 h-full overflow-hidden">
              {/* Left Column: AI + Calendar */}
              <div className="xl:col-span-8 flex flex-col gap-3 h-full overflow-hidden">
                {/* AI 智能解析 Island - 独立出来且高度更小 */}
                <div className="p-2 bg-white dark:bg-zinc-900 backdrop-blur-md rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-lg shadow-purple-500/5 flex-shrink-0 group hover:border-purple-500/30 transition-all duration-500">
                  <div className="flex items-center justify-between mb-1.5 px-1">
                    <p className="text-xs font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-500 uppercase tracking-widest flex items-center gap-2">
                      <Sparkles className="w-3.5 h-3.5 text-purple-500 animate-pulse" />
                      AI 智能解析助手
                    </p>
                  </div>
                  <AITaskInput />
                </div>

                {/* Calendar and Form Island - 填充剩余空间 */}
                <div className="flex-1 min-h-0 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-y-auto scrollbar-none pr-1">
                  <Calendar 
                    selectedDate={selectedDate} 
                    onDateSelect={setSelectedDate} 
                    view={view}
                    onViewChange={setView}
                  />
                  
                  <div className="mt-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    {addTaskMode === 'none' ? (
                      <button
                        onClick={() => setAddTaskMode('manual_time')}
                        className="w-full py-3 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-center gap-2 text-zinc-400 hover:text-zinc-600 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all group"
                      >
                        <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        <span className="text-sm font-medium">添加任务</span>
                      </button>
                    ) : (
                      <TaskForm 
                        selectedDate={selectedDate} 
                        onClose={() => setAddTaskMode('none')}
                        initialTimeMode="manual"
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Task List Island - 固定高度且可滑动 */}
              <div className="xl:col-span-4 h-full min-h-0 overflow-hidden">
                <div className="h-full p-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-y-auto scrollbar-none pr-4">
                  <TaskList selectedDate={selectedDate} taskFilter={taskFilter} />
                </div>
              </div>
            </div>
          )}

          {displayMode === 'history' && (
            <div className="h-full overflow-y-auto scrollbar-none p-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-6">所有任务历史</h2>
              {addTaskMode === 'none' ? (
                <button
                  onClick={() => setAddTaskMode('manual_time')}
                  className="w-full py-4 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-center gap-2 text-zinc-400 hover:text-zinc-600 hover:border-zinc-300 dark:hover:border-zinc-700 transition-all group mb-6"
                >
                  <Plus className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">添加任务</span>
                </button>
              ) : (
                <div className="mb-6">
                  <TaskForm 
                    selectedDate={selectedDate} 
                    onClose={() => setAddTaskMode('none')}
                    initialTimeMode="manual"
                  />
                </div>
              )}
              <TaskList selectedDate={selectedDate} taskFilter="all" showAllTasks={true} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
