'use client';

import { useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isPast,
  addMonths,
  subMonths,
  addWeeks,
  subWeeks,
} from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, List } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTaskStore } from '@/store/useTaskStore';

interface CalendarProps {
  selectedDate: Date;
  onDateSelect: (date: Date) => void;
  view: 'month' | 'week';
  onViewChange: (view: 'month' | 'week') => void;
}

export function Calendar({ selectedDate, onDateSelect, view, onViewChange }: CalendarProps) {
  const currentMonth = startOfMonth(selectedDate);
  const { tasks } = useTaskStore();

  const handlePrev = () => {
    if (view === 'month') {
      onDateSelect(subMonths(selectedDate, 1));
    } else {
      onDateSelect(subWeeks(selectedDate, 1));
    }
  };

  const handleNext = () => {
    if (view === 'month') {
      onDateSelect(addMonths(selectedDate, 1));
    } else {
      onDateSelect(addWeeks(selectedDate, 1));
    }
  };

  const getDays = () => {
    if (view === 'month') {
      const start = startOfWeek(startOfMonth(selectedDate), { weekStartsOn: 1 });
      const end = endOfWeek(endOfMonth(selectedDate), { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    } else {
      const start = startOfWeek(selectedDate, { weekStartsOn: 1 });
      const end = endOfWeek(selectedDate, { weekStartsOn: 1 });
      return eachDayOfInterval({ start, end });
    }
  };

  const days = getDays();
  const weekDays = ['一', '二', '三', '四', '五', '六', '日'];

  return (
    <div className="">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {format(selectedDate, view === 'month' ? 'yyyy年 MMMM' : 'yyyy年 MMMM d日', { locale: zhCN })}
          </h2>
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-lg">
            <button
              onClick={() => onViewChange('month')}
              className={cn(
                "px-2 py-0.5 text-xs rounded-md transition-all",
                view === 'month' 
                  ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-zinc-100 font-bold" 
                  : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
              )}
            >
              月
            </button>
            <button
              onClick={() => onViewChange('week')}
              className={cn(
                "px-2 py-0.5 text-xs rounded-md transition-all",
                view === 'week' 
                  ? "bg-white dark:bg-zinc-700 shadow-sm text-zinc-900 dark:text-zinc-100 font-bold" 
                  : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
              )}
            >
              周
            </button>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={handlePrev}
            className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => onDateSelect(new Date())}
            className="px-2 py-1 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
          >
            今天
          </button>
          <button
            onClick={handleNext}
            className="p-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {weekDays.map((day) => (
          <div key={day} className="text-center text-xs font-bold text-zinc-400 dark:text-zinc-500 py-1">
            {day}
          </div>
        ))}
        {days.map((day, i) => {
          const tasksForDay = tasks.filter(task => isSameDay(new Date(task.date), day));
          const isOverdue = tasksForDay.some(t => !t.completed && isPast(new Date(t.date)) && !isSameDay(new Date(t.date), new Date()));
          
          return (
            <button
              key={i}
              onClick={() => onDateSelect(day)}
              className={cn(
                "h-10 flex flex-col items-center justify-center rounded-lg transition-all relative group px-[3px]",
                !isSameMonth(day, selectedDate) && view === 'month' && "text-zinc-300 dark:text-zinc-600",
                isSameDay(day, new Date()) && "text-red-500 font-black",
                isSameDay(day, selectedDate) 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-500/20" 
                  : "hover:bg-zinc-100 dark:hover:bg-zinc-800"
              )}
            >
              {/* Hand-drawn overdue circle */}
              {isOverdue && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <svg viewBox="0 0 100 100" className="w-11 h-11 text-red-500/80 animate-in zoom-in-75 duration-700">
                    <path
                      d="M52.5,15.5 C35.5,12.5 18.5,25.5 14.5,48.5 C10.5,71.5 21.5,91.5 45.5,95.5 C69.5,99.5 91.5,87.5 95.5,65.5 C99.5,43.5 88.5,21.5 65.5,14.5 C55.5,11.5 43.5,15.5 38.5,21.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray="400"
                      className="animate-[draw_2s_ease-in-out_forwards]"
                      style={{
                        filter: 'drop-shadow(0px 0px 1px rgba(239, 68, 68, 0.3))'
                      }}
                    />
                  </svg>
                </div>
              )}

              <span className={cn(
                "text-sm font-bold tracking-tight transition-all duration-300 relative z-10",
                isSameDay(day, new Date()) && "text-xl font-black scale-110 drop-shadow-sm",
                isSameDay(day, selectedDate) && "text-lg font-black"
              )}>{format(day, 'd')}</span>
              {tasksForDay.length > 0 && (
                <div className="absolute bottom-1 flex gap-0.5 z-10">
                  {Array.from({ length: Math.min(tasksForDay.length, 3) }).map((_, idx) => (
                    <span key={idx} className={cn(
                      "w-1 h-1 rounded-full",
                      isSameDay(day, selectedDate) ? "bg-white" : "bg-blue-500"
                    )} />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
