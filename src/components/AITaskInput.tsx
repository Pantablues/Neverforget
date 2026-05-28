'use client';

import { useState, useRef } from 'react';
import { Sparkles, Loader2, Send, Calendar, Clock, Tag, X, Trash2, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTaskStore } from '@/store/useTaskStore';
import { format, addDays, startOfToday, parseISO } from 'date-fns';
import { zhCN } from 'date-fns/locale';

interface AITaskInputProps {
  onTaskCreated?: () => void;
}

interface ParsedTask {
  id: string;
  content: string;
  date: string;
  time: string;
  type: 'work' | 'personal' | 'important' | 'other';
  difficulty?: 'easy' | 'medium' | 'hard';
  estimatedHours?: number;
}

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

export function AITaskInput({ onTaskCreated }: AITaskInputProps) {
  const [input, setInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [parsedTasks, setParsedTasks] = useState<ParsedTask[]>([]);
  
  const addTask = useTaskStore((state) => state.addTask);
  const apiKeyConfig = useTaskStore((state) => state.apiKeyConfig);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!scrollRef.current) return;
    setIsDragging(true);
    setStartX(e.pageX - scrollRef.current.offsetLeft);
    setScrollLeft(scrollRef.current.scrollLeft);
    
    // 鼠标按下时暂停动画
    if (scrollRef.current.firstElementChild) {
      (scrollRef.current.firstElementChild as HTMLElement).style.animationPlayState = 'paused';
    }
  };

  const handleMouseLeave = () => {
    setIsDragging(false);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    // 停止拖动后恢复动画
    if (scrollRef.current?.firstElementChild) {
      (scrollRef.current.firstElementChild as HTMLElement).style.animationPlayState = 'running';
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - scrollRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    scrollRef.current.scrollLeft = scrollLeft - walk;
    
    // 拖动时暂停动画
    if (scrollRef.current.firstElementChild) {
      (scrollRef.current.firstElementChild as HTMLElement).style.animationPlayState = 'paused';
    }
  };

  const handleAnalyze = async () => {
    if (!input.trim() || isAnalyzing) return;

    if (!apiKeyConfig.apiKey) {
      alert('请先设置 AI API Key');
      return;
    }

    setIsAnalyzing(true);
    
    try {
      const provider = API_PROVIDERS[apiKeyConfig.provider as keyof typeof API_PROVIDERS] || API_PROVIDERS.deepseek;
      const currentDate = format(new Date(), 'yyyy-MM-dd');
      
      const systemPrompt = `
你是一个专业的日程管理助手。你的任务是从用户的自然语言描述中提取任务列表，并根据任务的难易程度进行排序。
今天的日期是: ${currentDate}。

请按以下 JSON 格式输出结果：
{
  "tasks": [
    {
      "content": "任务具体内容",
      "date": "YYYY-MM-DD",
      "time": "HH:mm",
      "type": "work | personal | important | other",
      "difficulty": "easy | medium | hard",
      "estimatedHours": 1
    }
  ]
}

规则：
1. 必须返回合法的 JSON 格式。
2. 日期必须是 YYYY-MM-DD 格式。如果描述中包含"明天"、"后天"等词，请根据今天日期计算出准确日期。
3. 时间必须是 HH:mm 格式（24小时制）。如果没有提到具体时间，请留空字符串或默认 09:00。
4. 类型必须从 [work, personal, important, other] 中选择：
   - 包含会议、报告、工作相关为 work。
   - 包含健身、买东西、生活琐事为 personal。
   - 包含紧急、必须、重要为 important。
   - 其他为 other。
5. 难易程度（difficulty）必须从 [easy, medium, hard] 中选择：
   - easy（简单）：单个简单动作，如"买咖啡"、"喝水"，预计耗时 < 1 小时
   - medium（中等）：需要一定思考或执行的任务，如"写报告"、"开会"，预计耗时 1-3 小时
   - hard（困难）：复杂任务或需要长时间专注，如"完成季度报告"、"准备演讲"，预计耗时 > 3 小时
6. estimatedHours（预计耗时）：根据任务难度给出预计需要的小时数（1-8小时）
7. 重要性排序：根据任务的难度和重要性，将任务按优先级从高到低排序。复杂任务、重要任务排在前面。
8. 如果一段话描述了多件事，请拆分成多个任务对象，并根据难易程度排序。例如"明天上午开会，下午去健身"应拆分为两个任务，开会排在健身前面（因为开会通常更复杂）。
9. "和"、"以及"如果连接的是两个独立动作，请拆分。如果是同一件事的组成部分（如"买苹果和香蕉"），请保留为一个任务。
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
            { role: 'user', content: input },
          ],
          response_format: { type: 'json_object' },
          stream: false,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API request failed: ${response.status}`);
      }

      const responseData = await response.json();
      const data = JSON.parse(responseData.choices[0].message.content);
      
      if (data.tasks && Array.from(data.tasks).length > 0) {
        const results = data.tasks.map((task: any) => ({
          ...task,
          id: crypto.randomUUID(),
        }));
        const sortedTasks = results.sort((a: ParsedTask, b: ParsedTask) => {
          const difficultyOrder: Record<string, number> = { hard: 0, medium: 1, easy: 2 };
          return difficultyOrder[a.difficulty || 'medium'] - difficultyOrder[b.difficulty || 'medium'];
        });
        setParsedTasks(sortedTasks);
        setShowResult(true);
      }
    } catch (error) {
      console.error('AI Analysis failed:', error);
      alert('AI 解析失败，请检查网络或稍后再试');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const confirmAllTasks = () => {
    parsedTasks.forEach(task => {
      addTask({
        content: task.content,
        date: task.date,
        time: task.time,
        type: task.type,
        attachments: []
      });
    });
    resetState();
    onTaskCreated?.();
  };

  const removeParsedTask = (id: string) => {
    const newTasks = parsedTasks.filter(t => t.id !== id);
    setParsedTasks(newTasks);
    if (newTasks.length === 0) {
      resetState();
    }
  };

  const resetState = () => {
    setInput('');
    setShowResult(false);
    setParsedTasks([]);
  };

  return (
    <div className="relative w-full">
      <div className={cn(
        "relative bg-white/80 dark:bg-zinc-900/80 backdrop-blur-sm rounded-xl border-2 transition-all duration-500 overflow-hidden shadow-sm",
        isAnalyzing 
          ? "border-purple-400 dark:border-purple-600 ring-4 ring-purple-500/10 shadow-purple-500/10 shadow-lg scale-[1.01]" 
          : "border-zinc-200 dark:border-zinc-800 focus-within:border-blue-500/50 focus-within:shadow-blue-500/5 focus-within:shadow-lg"
      )}>
        <div className="flex items-start p-2 gap-2">
          <div className={cn(
            "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-all duration-300 shadow-inner",
            isAnalyzing 
              ? "bg-gradient-to-br from-purple-100 to-blue-100 dark:from-purple-900/40 dark:to-blue-900/40 text-purple-600 dark:text-purple-400 rotate-12" 
              : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400"
          )}>
            {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
          </div>
          
          <div className="flex-1 min-w-0">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="试试：明天下午3点和张三开会..."
              className="w-full bg-transparent border-none outline-none resize-none text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 py-1 min-h-[32px] text-xs leading-relaxed"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  handleAnalyze();
                }
              }}
            />
          </div>

          <button
            onClick={handleAnalyze}
            disabled={!input.trim() || isAnalyzing}
            className={cn(
              "w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-300",
              input.trim() && !isAnalyzing 
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20 hover:scale-110 active:scale-95" 
                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-400"
            )}
          >
            <Send className="w-3 h-3" />
          </button>
        </div>

        {/* AI 解析结果展示列表 */}
        {showResult && parsedTasks.length > 0 && (
          <div className="border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 p-4 animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3 h-3" />
                AI 已识别出 {parsedTasks.length} 个任务
              </span>
              <button onClick={resetState} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-6 mb-6 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-zinc-200 dark:scrollbar-thumb-zinc-700">
              {/* 按日期分组展示 */}
              {Array.from(new Set(parsedTasks.map(t => t.date))).sort().map(date => (
                <div key={date} className="space-y-2">
                  <div className="flex items-center gap-2 px-1">
                    <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
                      {format(parseISO(date), 'yyyy年 MM月dd日', { locale: zhCN })}
                    </span>
                    <div className="flex-1 h-px bg-zinc-100 dark:bg-zinc-800" />
                  </div>
                  
                  <div className="space-y-2 ml-2">
                    {parsedTasks.filter(t => t.date === date).map((task) => (
                      <div key={task.id} className="group/item relative bg-white dark:bg-zinc-800 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 shadow-sm transition-all hover:border-purple-500/30">
                        <div className="flex justify-between items-start gap-3">
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap gap-2">
                              <div className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 dark:bg-blue-900/20 rounded text-[10px] font-bold text-blue-600 dark:text-blue-400">
                                <Clock className="w-2.5 h-2.5" />
                                {task.time}
                              </div>
                              <div className="flex items-center gap-1 px-2 py-0.5 bg-purple-50 dark:bg-purple-900/20 rounded text-[10px] font-bold text-purple-600 dark:text-purple-400">
                                <Tag className="w-2.5 h-2.5" />
                                {task.type === 'work' ? '工作' : task.type === 'personal' ? '生活' : task.type === 'important' ? '重要' : '其他'}
                              </div>
                            </div>
                            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                              {task.content}
                            </p>
                          </div>
                          <button 
                            onClick={() => removeParsedTask(task.id)}
                            className="p-1.5 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={confirmAllTasks}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-purple-500/20 transition-all flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                全部确认创建
              </button>
              <button
                onClick={resetState}
                className="px-6 py-2.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-xl text-sm font-medium hover:bg-zinc-50 transition-all"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>
      
      {/* 底部提示词 */}
      {!showResult && (
        <div 
          ref={scrollRef}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          className={cn(
            "mt-2 flex gap-2 overflow-x-auto pb-1 scrollbar-none select-none",
            isDragging ? "cursor-grabbing" : "cursor-grab"
          )}
        >
          <div className="flex gap-2 animate-infinite-scroll">
            {[
              '明天九点开会，下午三点健身', 
              '周五买咖啡和去图书馆', 
              '今天晚上八点看电影', 
              '下周一交报告和发邮件',
              '每天早上8点提醒我喝水',
              '3月15日去上海出差',
              '记得后天下午带猫去洗澡',
              '每个周六上午去爬山'
            ].map((hint, idx) => (
              <button
                key={`${hint}-${idx}`}
                onClick={() => !isDragging && setInput(hint)}
                onMouseUp={(e) => isDragging && e.stopPropagation()}
                className="whitespace-nowrap px-3 py-1 rounded-full bg-white dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/50 text-[10px] font-bold text-zinc-500 hover:text-blue-500 hover:border-blue-500/50 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 shadow-sm"
              >
                {hint}
              </button>
            ))}
            {/* 复制一份实现无缝滚动 */}
            {[
              '明天九点开会，下午三点健身', 
              '周五买咖啡和去图书馆', 
              '今天晚上八点看电影', 
              '下周一交报告和发邮件',
              '每天早上8点提醒我喝水',
              '3月15日去上海出差',
              '记得后天下午带猫去洗澡',
              '每个周六上午去爬山'
            ].map((hint, idx) => (
              <button
                key={`${hint}-copy-${idx}`}
                onClick={() => !isDragging && setInput(hint)}
                onMouseUp={(e) => isDragging && e.stopPropagation()}
                className="whitespace-nowrap px-3 py-1 rounded-full bg-white dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700/50 text-[10px] font-bold text-zinc-500 hover:text-blue-500 hover:border-blue-500/50 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all duration-300 shadow-sm"
              >
                {hint}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
