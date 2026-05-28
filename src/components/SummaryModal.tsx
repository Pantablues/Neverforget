'use client';

import { useState } from 'react';
import { Sparkles, X, Loader2, Heart, Music, Quote, CheckCircle, Clock, Calendar as CalendarIcon, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTaskStore } from '@/store/useTaskStore';
import { isWithinInterval, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek, format, differenceInDays } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const API_PROVIDERS = {
  openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-3.5-turbo' },
  claude: { baseUrl: 'https://api.anthropic.com/v1', model: 'claude-3-haiku-20240307' },
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-pro' },
  deepseek: { baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
  moonshot: { baseUrl: 'https://api.moonshot.cn/v1', model: 'moonshot-v1-8k' },
  zhipu: { baseUrl: 'https://open.bigmodel.cn/api/paas/v4', model: 'glm-4-flash' },
  qwen: { baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-turbo' },
  custom: { baseUrl: '', model: '' },
};

interface SummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'week' | 'month';
}

export function SummaryModal({ isOpen, onClose, type }: SummaryModalProps) {
  const [summary, setSummary] = useState('');
  const [stats, setStats] = useState<{
    total: number;
    completed: number;
    pending: number;
    completionRate: number;
    streakDays: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [chartData, setChartData] = useState<{ date: string; count: number }[]>([]);
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | null>(null);
  const { tasks, apiKeyConfig } = useTaskStore();

  const handleGenerate = async () => {
    setIsLoading(true);
    setSummary('');
    setStats(null);

    try {
      const now = new Date();
      const interval = type === 'week'
        ? { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) }
        : { start: startOfMonth(now), end: endOfMonth(now) };

      setDateRange(interval);

      const filteredTasks = tasks.filter(task => {
        const taskDate = new Date(task.date);
        return isWithinInterval(taskDate, interval);
      });

      if (filteredTasks.length === 0) {
        setSummary('这段时间好像还没留下什么足迹呢。没关系，每一个今天都是新的开始。');
        setChartData([]);
        setIsLoading(false);
        return;
      }

      const completedCount = filteredTasks.filter(t => t.completed).length;
      const pendingCount = filteredTasks.length - completedCount;
      const completionRate = Math.round((completedCount / filteredTasks.length) * 100);

      const generateChartData = (taskList: typeof filteredTasks, interval: { start: Date; end: Date }) => {
        const days = [];
        const current = new Date(interval.start);
        while (current <= interval.end) {
          days.push(new Date(current));
          current.setDate(current.getDate() + 1);
        }

        return days.map(day => {
          const dayStr = day.toISOString().split('T')[0];
          const count = taskList.filter(t => t.date.startsWith(dayStr) && t.completed).length;
          return { date: format(day, 'MM/dd'), count };
        });
      };

      const chartData = generateChartData(filteredTasks, interval);

      const calculateStreak = () => {
        const completedDates = filteredTasks
          .filter(t => t.completed)
          .map(t => new Date(t.date).getTime());
        const uniqueDates = Array.from(new Set(completedDates)).sort((a, b) => b - a);
        
        if (uniqueDates.length === 0) return 0;
        
        let streak = 0;
        const today = new Date().setHours(0, 0, 0, 0);
        
        if (uniqueDates[0] === today || uniqueDates[0] === today - 86400000) {
          let currentDate = today;
          for (const date of uniqueDates) {
            const diff = (currentDate - date) / 86400000;
            if (diff <= 1) {
              streak++;
              currentDate = date;
            } else {
              break;
            }
          }
        }
        
        return streak;
      };

      setStats({
        total: filteredTasks.length,
        completed: completedCount,
        pending: pendingCount,
        completionRate,
        streakDays: calculateStreak(),
      });

      const provider = API_PROVIDERS[apiKeyConfig.provider as keyof typeof API_PROVIDERS] || API_PROVIDERS.deepseek;

      const systemPrompt = `
你是一位温暖贴心的助手，擅长回顾和总结用户的日程安排。
请根据以下数据生成一段温暖、有洞察力的总结，帮助用户回顾这段时间的点滴。

数据：
- 时间段：${type === 'week' ? '本周' : '本月'}
- 总任务数：${filteredTasks.length}
- 已完成：${completedCount}
- 待完成：${pendingCount}
- 完成率：${completionRate}%

请生成一段温暖、有洞察力的总结（200字以内），包含：
1. 对用户努力的肯定
2. 对完成情况的温和点评
3. 对未来的鼓励
语气要温暖、真诚，像一位理解你的朋友。
`;

      const response = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKeyConfig.apiKey}`,
        },
        body: JSON.stringify({
          model: provider.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: '请生成我的时光总结' },
          ],
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || 'Failed to generate summary');
      }

      const responseData = await response.json();
      const summaryText = responseData.choices[0].message.content;
      setSummary(summaryText);
      setChartData(chartData);
    } catch (error) {
      console.error('Summary generation error:', error);
      const errorMessage = error instanceof Error ? error.message : '生成总结失败';
      setSummary(`错误：${errorMessage}\n\n请检查您的 API Key 是否正确配置。`);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="relative w-full max-w-lg bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
        {/* Background gradient effect */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 via-blue-500 to-indigo-500" />
        
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center text-purple-600 dark:text-purple-400">
                <Music className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-100">
                  {type === 'week' ? '本周时光纪' : '本月时光纪'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">来自 AI 的暖心总结</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full transition-colors text-zinc-400"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative min-h-[200px] flex flex-col items-center justify-center text-center">
            {isLoading ? (
              <div className="space-y-4">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500 mx-auto" />
                <p className="text-sm text-zinc-500 animate-pulse italic">正在为您写下这段时光的回响...</p>
              </div>
            ) : summary ? (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                {stats && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/30">
                      <div className="flex items-center gap-1.5 mb-1">
                        <CheckCircle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        <span className="text-[9px] font-bold text-blue-600 dark:text-blue-400 uppercase">已完成</span>
                      </div>
                      <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">{stats.completed}</p>
                      <p className="text-[9px] text-blue-600/70 dark:text-blue-400/70">任务</p>
                    </div>
                    <div className="p-2.5 bg-orange-50 dark:bg-orange-900/20 rounded-xl border border-orange-100 dark:border-orange-900/30">
                      <div className="flex items-center gap-1.5 mb-1">
                        <Clock className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                        <span className="text-[9px] font-bold text-orange-600 dark:text-orange-400 uppercase">进行中</span>
                      </div>
                      <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">{stats.pending}</p>
                      <p className="text-[9px] text-orange-600/70 dark:text-orange-400/70">任务</p>
                    </div>
                    <div className="p-2.5 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-100 dark:border-green-900/30">
                      <div className="flex items-center gap-1.5 mb-1">
                        <TrendingUp className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                        <span className="text-[9px] font-bold text-green-600 dark:text-green-400 uppercase">完成率</span>
                      </div>
                      <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">{stats.completionRate}%</p>
                      <p className="text-[9px] text-green-600/70 dark:text-green-400/70">成功率</p>
                    </div>
                    <div className="p-2.5 bg-purple-50 dark:bg-purple-900/20 rounded-xl border border-purple-100 dark:border-purple-900/30">
                      <div className="flex items-center gap-1.5 mb-1">
                        <CalendarIcon className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                        <span className="text-[9px] font-bold text-purple-600 dark:text-purple-400 uppercase">连续</span>
                      </div>
                      <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">{stats.streakDays}</p>
                      <p className="text-[9px] text-purple-600/70 dark:text-purple-400/70">天</p>
                    </div>
                  </div>
                )}
                
                <div className="relative px-2">
                  <Quote className="absolute -top-3 -left-3 w-6 h-6 text-purple-500/10 rotate-180" />
                  <p className="text-base font-medium text-zinc-800 dark:text-zinc-200 leading-relaxed italic">
                    {summary}
                  </p>
                  <Quote className="absolute -bottom-3 -right-3 w-6 h-6 text-purple-500/10" />
                </div>
                
                <div className="flex items-center justify-center gap-2 text-red-500/50">
                  <Heart className="w-3.5 h-3.5 fill-current" />
                  <span className="text-[10px] font-medium tracking-widest uppercase">Never Forget</span>
                </div>
                
                <div className="flex items-center justify-center gap-2 text-purple-500/50">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span className="text-[10px] font-medium tracking-widest uppercase">Keep Growing</span>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {chartData.length > 0 && (
                  <div className="w-full px-4">
                    <h4 className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-3">完成趋势</h4>
                    <div className="relative h-32 w-full">
                      <svg className="w-full h-full overflow-visible" viewBox="0 0 100 50" preserveAspectRatio="none">
                        {/* Grid lines */}
                        {[0, 1, 2, 3, 4].map(i => (
                          <line
                            key={`grid-${i}`}
                            x1="0"
                            y1={i * 10}
                            x2="100"
                            y2={i * 10}
                            stroke="currentColor"
                            strokeOpacity="0.1"
                            className="text-zinc-400 dark:text-zinc-500"
                          />
                        ))}
                        {/* Line chart */}
                        {chartData.length > 1 && (() => {
                          const maxCount = Math.max(...chartData.map(d => d.count), 1);
                          const points = chartData.map((d, i) => {
                            const x = (i / (chartData.length - 1)) * 100;
                            const y = 50 - (d.count / maxCount) * 40;
                            return `${x},${y}`;
                          }).join(' ');
                          return (
                            <polyline
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              points={points}
                              className="text-purple-500"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          );
                        })()}
                        {/* Data points */}
                        {chartData.map((d, i) => {
                          const maxCount = Math.max(...chartData.map(d => d.count), 1);
                          const x = (i / (chartData.length - 1)) * 100;
                          const y = 50 - (d.count / maxCount) * 40;
                          return (
                            <g key={i}>
                              <circle
                                cx={x}
                                cy={y}
                                r="1.5"
                                className="fill-purple-500 stroke-white dark:stroke-zinc-900"
                                strokeWidth="0.5"
                              />
                              {d.count > 0 && (
                                <text
                                  x={x}
                                  y={y - 3}
                                  fontSize="3"
                                  textAnchor="middle"
                                  className="fill-zinc-600 dark:fill-zinc-400"
                                >
                                  {d.count}
                                </text>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    </div>
                    <div className="flex justify-between text-[10px] text-zinc-400 mt-2">
                      <span>{dateRange ? format(dateRange.start, 'M月d日') : ''}</span>
                      <span>{dateRange ? format(dateRange.end, 'M月d日') : ''}</span>
                    </div>
                  </div>
                )}
                <div className="w-20 h-20 rounded-full bg-zinc-50 dark:bg-zinc-800/50 flex items-center justify-center mx-auto mb-4 border border-zinc-100 dark:border-zinc-700">
                  <Sparkles className="w-10 h-10 text-purple-400" />
                </div>
                <p className="text-zinc-500 dark:text-zinc-400 text-sm max-w-xs mx-auto leading-relaxed">
                  回顾这些日子的点点滴滴，<br />
                  有些话想对辛苦了这么久的你。
                </p>
                <button
                  onClick={handleGenerate}
                  className="w-full py-4 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl font-bold shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 group"
                >
                  <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                  生成我的时光纪
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="bg-zinc-50 dark:bg-zinc-800/30 p-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-center gap-4">
          <button 
            onClick={onClose}
            className="text-sm font-bold text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200 transition-colors"
          >
            知道啦！
          </button>
        </div>
      </div>
    </div>
  );
}
