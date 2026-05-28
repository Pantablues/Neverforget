'use client';

import { useEffect, useState } from 'react';
import { useTaskStore } from '@/store/useTaskStore';

export function ThemeWrapper({ children }: { children: React.ReactNode }) {
  const isDarkMode = useTaskStore((state) => state.isDarkMode);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      if (isDarkMode) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, [isDarkMode, isMounted]);

  // Don't return null, just render children. 
  // The dark class will be applied as soon as isMounted is true.
  if (!isMounted) {
    return null;
  }
  return <>{children}</>;
}
