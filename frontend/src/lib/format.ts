// 日期、数字、文本格式化工具

function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${formatDate(iso)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 2026 年 12 月 17 日 · 周四 */
export function formatLongDate(date: Date = new Date()): string {
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${date.getFullYear()} 年 ${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${weekdays[date.getDay()]}`;
}

/** 动态时间：今天 HH:mm / 昨日 / MM-DD */
export function formatActivityTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const startOfDay = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diffDays <= 0) return formatTime(iso);
  if (diffDays === 1) return '昨日';
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** 数字缩写：128400 -> 128.4k；1200 -> 1.2k */
export function formatK(n: number): string {
  if (n >= 10000) {
    const v = n / 1000;
    const s = v.toFixed(1).replace(/\.0$/, '');
    return `${s}k`;
  }
  if (n >= 1000) {
    const v = n / 1000;
    const s = v.toFixed(1).replace(/\.0$/, '');
    return `${s}k`;
  }
  return formatInt(n);
}

export function formatInt(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}

export function formatSigned(n: number): string {
  return n >= 0 ? `+${n}` : `${n}`;
}

/** 去掉 Markdown 标记后的纯文本 */
export function stripMarkdown(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[a-zA-Z0-9-]*\n?/g, ''))
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?(\[!?[A-Z]+\]?)?/gm, '')
    .replace(/[*_~]/g, '')
    .trim();
}

/** 与后端同口径估算字数：中文按字，英文/数字连续串按词，代码计入，空白不计 */
export function estimateWordCount(md: string): number {
  const text = md
    .replace(/```[a-zA-Z0-9-]*\n?/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`~\-|]/g, ' ');
  const cjk = (text.match(/[一-鿿㐀-䶿]/g) || []).length;
  const words = (text.replace(/[一-鿿㐀-䶿]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
  return cjk + words;
}

export function estimateReadingMinutes(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 300));
}

export function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function greeting(hour: number = new Date().getHours()): string {
  if (hour < 6) return '夜深了';
  if (hour < 9) return '早上好';
  if (hour < 12) return '上午好';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function cnDateParts(iso: string) {
  const d = new Date(iso);
  return { md: `${pad(d.getMonth() + 1)}/${pad(d.getDate())}` };
}
