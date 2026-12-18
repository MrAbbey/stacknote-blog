import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** 与客户端/服务端组件通用的类名合并工具（无 'use client'） */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
