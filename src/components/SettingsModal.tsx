'use client';

import { X, Moon, Sun, Trash2, Shield, Info, ChevronLeft, ChevronRight, Download, Upload, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useRef, useEffect } from 'react';
import { useTaskStore } from '@/store/useTaskStore';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  const { isDarkMode, toggleDarkMode, tasks, deleteTask, apiKeyConfig, setApiKeyConfig, importData } = useTaskStore();
  const [providerIndex, setProviderIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [tempApiKey, setTempApiKey] = useState('');
  const [tempProvider, setTempProvider] = useState<string>('deepseek');
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const providers = [
    { id: 'openai', name: 'OpenAI', color: 'bg-red-500', icon: '🔴' },
    { id: 'claude', name: 'Claude', color: 'bg-orange-500', icon: '🟠' },
    { id: 'gemini', name: 'Gemini', color: 'bg-blue-500', icon: '🔵' },
    { id: 'deepseek', name: 'DeepSeek', color: 'bg-purple-500', icon: '🟣' },
    { id: 'moonshot', name: '月之暗面', color: 'bg-indigo-500', icon: '🌑' },
    { id: 'zhipu', name: '智谱AI', color: 'bg-cyan-500', icon: '💡' },
    { id: 'qwen', name: '通义千问', color: 'bg-amber-500', icon: '✨' },
    { id: 'custom', name: '自定义', color: 'bg-zinc-500', icon: '⚙️' },
  ];

  useEffect(() => {
    if (isOpen) {
      setTempProvider(apiKeyConfig.provider);
      setTempApiKey(apiKeyConfig.apiKey);
      setIsEditing(false);
      setTestStatus('idle');
      setTestMessage('');
    }
  }, [isOpen, apiKeyConfig]);

  useEffect(() => {
    if (!isOpen && tempProvider) {
      setTempProvider(apiKeyConfig.provider);
      setTempApiKey(apiKeyConfig.apiKey);
    }
  }, [apiKeyConfig, isOpen]);

  const currentProvider = providers.find(p => p.id === tempProvider) || providers[0];

  if (!isOpen) return null;

  const clearAllTasks = () => {
    if (confirm('确定要清除所有任务吗？此操作无法撤销。')) {
      tasks.forEach(task => deleteTask(task.id));
    }
  };

  const handleExport = () => {
    const exportObj = {
      tasks,
      isDarkMode,
      apiKeyConfig,
      exportDate: new Date().toISOString(),
      version: '1.0.0',
    };
    const data = JSON.stringify(exportObj, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neverforget-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importData(content);
      setImportStatus(success ? 'success' : 'error');
      if (success) {
        setTimeout(() => setImportStatus('idle'), 2000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleProviderChange = (providerId: string, index: number) => {
    setProviderIndex(index);
    setTempProvider(providerId);
  };

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTempApiKey(e.target.value);
  };

  const handleSave = () => {
    setApiKeyConfig({ provider: tempProvider as any, apiKey: tempApiKey });
    setIsEditing(false);
  };

  const handleTestConnection = async () => {
    if (!tempApiKey) {
      setTestStatus('error');
      setTestMessage('请输入 API Key');
      return;
    }

    setTestStatus('testing');
    setTestMessage('');

    try {
      const response = await fetch('/api/test-connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiKey: tempApiKey,
          provider: tempProvider,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setTestStatus('success');
        setTestMessage(`连接成功！当前模型：${data.model || '未知模型'}`);
      } else {
        setTestStatus('error');
        setTestMessage(data.error || '连接失败，请检查 API Key');
      }
    } catch (error) {
      setTestStatus('error');
      setTestMessage('网络错误，请稍后重试');
    }
  };

  const handleOpen = () => {
    setTempProvider(apiKeyConfig.provider);
    setTempApiKey(apiKeyConfig.apiKey);
    setIsEditing(false);
    setTestStatus('idle');
    setTestMessage('');
  };

  const scrollLeft = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: -200, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 animate-in fade-in zoom-in duration-200 max-h-[90vh] flex flex-col">
        <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50 dark:bg-zinc-800/50 flex-shrink-0">
          <h3 className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            设置
          </h3>
          <button
            onClick={() => {
              setApiKeyConfig({ provider: tempProvider as any, apiKey: tempApiKey });
              onClose();
            }}
            className="p-2 hover:bg-zinc-200 dark:hover:bg-zinc-700 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-zinc-200 dark:scrollbar-thumb-zinc-700 scrollbar-track-transparent">
          {/* Data Section */}
          <section className="space-y-2">
            <h4 className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-3 h-3" />
              数据管理
            </h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2.5 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-100 dark:border-zinc-800">
                <div className="flex flex-col">
                  <span className="text-sm font-medium">任务总数</span>
                  <span className="text-xs text-zinc-500">{tasks.length} 条已存储的任务</span>
                </div>
                <button
                  onClick={clearAllTasks}
                  className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors flex items-center gap-1.5 text-xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  全部清空
                </button>
              </div>
              
              {/* Export/Import Buttons */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleExport}
                  className="flex items-center justify-center gap-2 p-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg border border-blue-100 dark:border-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors text-xs font-medium"
                >
                  <Download className="w-3.5 h-3.5" />
                  导出备份
                </button>
                <button
                  onClick={handleImportClick}
                  className={cn(
                    "flex items-center justify-center gap-2 p-2.5 rounded-lg border transition-colors text-xs font-medium",
                    importStatus === 'success'
                      ? "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-100 dark:border-green-900/30"
                      : importStatus === 'error'
                      ? "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 border-red-100 dark:border-red-900/30"
                      : "bg-zinc-50 dark:bg-zinc-800/50 text-zinc-600 dark:text-zinc-400 border-zinc-100 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                  )}
                >
                  {importStatus === 'success' ? (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" />
                      导入成功
                    </>
                  ) : importStatus === 'error' ? (
                    <>
                      <X className="w-3.5 h-3.5" />
                      导入失败
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5" />
                      导入恢复
                    </>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
              
              <p className="text-[9px] text-zinc-400 dark:text-zinc-500 leading-relaxed">
                导出备份：将所有任务数据保存为 JSON 文件，可随时恢复。
                <br />
                导入恢复：从备份文件恢复数据，会覆盖当前所有任务。
              </p>
            </div>
          </section>

          {/* API Key Section */}
          <section className="space-y-2">
            <h4 className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-2">
              <Shield className="w-3 h-3" />
              AI API 配置
            </h4>
            <div className="space-y-3 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg border border-zinc-100 dark:border-zinc-800">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-900/10 rounded-md border border-blue-100 dark:border-blue-900/20">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-blue-700 dark:text-blue-300">当前配置</span>
                  <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                    {currentProvider.name}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className={cn("w-1.5 h-1.5 rounded-full", currentProvider.color)} />
                  <span className="text-[9px] text-blue-600 dark:text-blue-400 truncate max-w-[150px]">
                    {tempApiKey ? '已配置' : '未配置'}
                  </span>
                </div>
              </div>
              
              <div className="space-y-1.5">
                <label className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                  选择厂商
                </label>
                <div className="relative">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <button
                      onClick={scrollLeft}
                      className="p-1.5 rounded-md bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors text-zinc-600 dark:text-zinc-300 flex-shrink-0"
                      disabled={providerIndex === 0}
                    >
                      <ChevronLeft className="w-3 h-3" />
                    </button>
                    <div
                      ref={scrollContainerRef}
                      className="flex-1 overflow-x-auto scrollbar-hide -mx-2 px-2 py-0.5"
                      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                      <div className="flex gap-1.5 min-w-max">
                        {providers.map((provider, index) => (
                          <button
                            key={provider.id}
                            onClick={() => handleProviderChange(provider.id, index)}
                            className={cn(
                              "flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all whitespace-nowrap text-[10px]",
                              tempProvider === provider.id
                                ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-sm ring-1 ring-blue-500/20"
                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                            )}
                          >
                            <span className={cn("w-1.5 h-1.5 rounded-full", provider.color)} />
                            <span className="font-medium">{provider.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={scrollRight}
                      className="p-1.5 rounded-md bg-zinc-200 dark:bg-zinc-700 hover:bg-zinc-300 dark:hover:bg-zinc-600 transition-colors text-zinc-600 dark:text-zinc-300 flex-shrink-0"
                      disabled={providerIndex === providers.length - 1}
                    >
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
              
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-medium text-zinc-500 dark:text-zinc-400">
                    API Key
                  </label>
                  {!isEditing && tempApiKey && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="text-[10px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                    >
                      修改
                    </button>
                  )}
                </div>
                <div className="flex gap-1.5">
                  <input
                    type={isEditing ? "text" : "password"}
                    value={tempApiKey}
                    onChange={handleApiKeyChange}
                    placeholder="请输入您的 API Key"
                    className="flex-1 px-2.5 py-1.5 text-xs bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
                  />
                  {isEditing && (
                    <button
                      onClick={handleSave}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-md transition-colors flex-shrink-0"
                    >
                      确认
                    </button>
                  )}
                </div>
                <p className="text-[9px] text-zinc-400">
                  API Key 仅存储在本地浏览器，不会上传到任何服务器
                </p>
              </div>

              <div className="pt-2.5 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTestConnection}
                    disabled={testStatus === 'testing'}
                    className={cn(
                      "flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-all flex items-center justify-center gap-1.5",
                      testStatus === 'testing'
                        ? "bg-zinc-200 dark:bg-zinc-700 text-zinc-500 cursor-not-allowed"
                        : "bg-green-600 hover:bg-green-700 text-white shadow-sm shadow-green-500/20"
                    )}
                  >
                    {testStatus === 'testing' ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        测试中...
                      </>
                    ) : (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full" />
                        测试连接
                      </>
                    )}
                  </button>
                </div>
                {testMessage && (
                  <div
                    className={cn(
                      "mt-1.5 px-2.5 py-1.5 rounded-md text-[10px] font-medium flex items-center gap-1.5",
                      testStatus === 'success'
                        ? "bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 border border-green-100 dark:border-green-900/30"
                        : "bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 border border-red-100 dark:border-red-900/30"
                    )}
                  >
                    {testStatus === 'success' ? (
                      <div className="w-3.5 h-3.5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full bg-red-500 flex items-center justify-center flex-shrink-0">
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </div>
                    )}
                    <span className="truncate">{testMessage}</span>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* About Section */}
          <section className="space-y-2">
            <h4 className="text-xs font-semibold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider flex items-center gap-2">
              <Info className="w-3 h-3" />
              关于
            </h4>
            <div className="p-2.5 bg-blue-50 dark:bg-blue-900/10 rounded-lg border border-blue-100 dark:border-blue-900/30">
              <p className="text-[10px] text-blue-700 dark:text-blue-300 leading-relaxed">
                NeverForget 是一款本地运行的备忘录软件。所有数据均存储在您的浏览器本地，不会上传到任何服务器，保护您的隐私安全。
              </p>
            </div>
          </section>
        </div>

        <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-100 dark:border-zinc-800 text-center flex-shrink-0">
          <p className="text-[9px] text-zinc-400">版本 v1.0.0 · 本地存储已启用</p>
        </div>
      </div>
    </div>
  );
}
