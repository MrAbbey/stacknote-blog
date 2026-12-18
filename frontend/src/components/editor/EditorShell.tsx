'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bold,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  Upload,
  X,
} from 'lucide-react';
import { Button, Input, Modal, Select, Switch, Textarea, cn } from '@/components/ui';
import { useToast } from '@/components/ui/Toast';
import { CoverImage } from '@/components/ui/CoverImage';
import { MarkdownContent } from '@/components/post-detail/MarkdownContent';
import { useAdminUser } from '@/components/layout/AdminShell';
import {
  createPost,
  getAdminPost,
  getHotTags,
  getTopics,
  patchPost,
  publishPost,
  uploadImage,
} from '@/lib/api/endpoints';
import { ApiError } from '@/lib/api/client';
import { MAX_TAGS } from '@/lib/constants';
import { estimateReadingMinutes, estimateWordCount, formatTime } from '@/lib/format';
import { SLUG_RE } from '@/lib/validators';
import type { AdminPostDetail, CoverVariant, EditorPayload, TopicDto, Visibility } from '@/types';

type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error';
type ScheduleMode = 'now' | 'schedule';

function toLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function localInputToIso(v: string): string | null {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function EditorShell({ postId: initialPostId }: { postId?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const adminUser = useAdminUser();

  // 表单字段
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [contentMd, setContentMd] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [subCategoryId, setSubCategoryId] = useState<number | ''>('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [visibility, setVisibility] = useState<Visibility>('PUBLIC');
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [coverVariant] = useState<CoverVariant>('ORANGE');
  const [seoDescription, setSeoDescription] = useState('');
  const [slug, setSlug] = useState('');
  const [scheduleMode, setScheduleMode] = useState<ScheduleMode>('now');
  const [publishAtInput, setPublishAtInput] = useState('');

  // 元数据
  const [postId, setPostId] = useState<number | null>(initialPostId ? Number(initialPostId) : null);
  const [, setDisplayStatus] = useState<string>(initialPostId ? '' : 'DRAFT');
  const [wordCount, setWordCount] = useState(0);
  const [readingMinutes, setReadingMinutes] = useState(1);
  const [updatedAt, setUpdatedAt] = useState<string>('');
  const [savedAt, setSavedAt] = useState<string>('');
  const [saveState, setSaveState] = useState<SaveState>(initialPostId ? 'idle' : 'saved');

  // 字典
  const [topics, setTopics] = useState<TopicDto[]>([]);
  const [hotTags, setHotTags] = useState<string[]>([]);
  const [loadingPost, setLoadingPost] = useState(!!initialPostId);
  const [loadError, setLoadError] = useState('');

  // UI
  const [mobileSettingsOpen, setMobileSettingsOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [manualSaving, setManualSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadingCover, setUploadingCover] = useState(false);
  const [moreToolsOpen, setMoreToolsOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const contentRef = useRef<HTMLTextAreaElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const contentImageRef = useRef<HTMLInputElement>(null);
  const dirtyRef = useRef(false);
  const versionRef = useRef(0);
  const savingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readyRef = useRef(!initialPostId);
  const suppressRef = useRef(false);
  const mountedEffectRef = useRef(false);
  const formRef = useRef({} as Record<string, unknown>);
  const postIdRef = useRef<number | null>(postId);
  postIdRef.current = postId;

  const selectedTopic = useMemo(() => topics.find((t) => t.id === categoryId), [topics, categoryId]);
  const subCategories = selectedTopic?.subCategories ?? [];

  // 同步最新表单值供自动保存读取
  formRef.current = { title, summary, contentMd, categoryId, subCategoryId, tags, visibility, coverImageUrl, coverVariant, seoDescription, slug, scheduleMode, publishAtInput };

  const payload = useCallback((): EditorPayload => ({
    title,
    contentMd,
    summary,
    categoryId: categoryId === '' ? null : categoryId,
    subCategoryId: subCategoryId === '' ? null : subCategoryId,
    tags,
    visibility,
    coverImageUrl: coverImageUrl || null,
    coverVariant,
    seoDescription,
    slug: slug.trim(),
    publishAt: scheduleMode === 'schedule' ? localInputToIso(publishAtInput) : null,
  }), [title, contentMd, summary, categoryId, subCategoryId, tags, visibility, coverImageUrl, coverVariant, seoDescription, slug, scheduleMode, publishAtInput]);

  const applySaved = useCallback((res: AdminPostDetail) => {
    setWordCount(res.wordCount);
    setReadingMinutes(res.readingTimeMinutes);
    setUpdatedAt(res.updatedAt);
    setSavedAt(res.savedAt || res.updatedAt);
    if (res.status) setDisplayStatus(res.displayStatus || res.status);
    if (res.slug && !slug.trim()) {
      setSlug(res.slug);
    }
  }, [slug]);

  // 加载字典与已有文章
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [t, h] = await Promise.all([getTopics(), getHotTags(30)]);
        if (!cancelled) {
          setTopics(t.items);
          setHotTags(h.items.map((x) => x.name));
        }
      } catch {
        // 字典加载失败不阻塞编辑
      }
      if (initialPostId) {
        try {
          const p = await getAdminPost(initialPostId);
          if (cancelled) return;
          suppressRef.current = true;
          setTitle(p.title);
          setSummary(p.summary || '');
          setContentMd(p.contentMd || '');
          setCategoryId(p.categoryId ?? '');
          setSubCategoryId(p.subCategoryId ?? '');
          setTags(p.tags.map((t) => t.name));
          setVisibility(p.visibility);
          setCoverImageUrl(p.coverImageUrl);
          setSeoDescription(p.seoDescription || '');
          setSlug(p.slug || '');
          if (p.publishAt && p.status !== 'PUBLISHED') {
            setScheduleMode('schedule');
            setPublishAtInput(toLocalInput(p.publishAt));
          }
          setWordCount(p.wordCount);
          setReadingMinutes(p.readingTimeMinutes);
          setUpdatedAt(p.updatedAt);
          setSavedAt(p.updatedAt);
          setDisplayStatus(p.displayStatus);
          setSaveState('saved');
          readyRef.current = true;
        } catch (e) {
          if (!cancelled) setLoadError(e instanceof ApiError ? e.message : '文章加载失败');
        } finally {
          if (!cancelled) setLoadingPost(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initialPostId]);

  const save = useCallback(
    async (mode: 'AUTOSAVE' | 'MANUAL', silent = false): Promise<AdminPostDetail | null> => {
      const f = formRef.current as { title: string; contentMd: string };
      if (savingRef.current) {
        if (mode === 'MANUAL') {
          // 等待当前保存结束再继续交给调用方重试
          await new Promise((r) => setTimeout(r, 300));
        } else {
          return null;
        }
      }
      const hasContent = f.title.trim() !== '' || f.contentMd.trim() !== '';
      if (!postIdRef.current && !hasContent) {
        if (!silent) toast('请先填写标题或正文', 'info');
        return null;
      }
      const myVersion = versionRef.current;
      savingRef.current = true;
      setSaveState('saving');
      try {
        const body = payload();
        let res: AdminPostDetail;
        if (!postIdRef.current) {
          res = await createPost(body);
          setPostId(res.id);
          postIdRef.current = res.id;
          window.history.replaceState(null, '', `/admin/posts/${res.id}/edit`);
        } else {
          res = await patchPost(postIdRef.current, mode, body);
        }
        applySaved(res);
        if (versionRef.current === myVersion) {
          dirtyRef.current = false;
          setSaveState('saved');
        } else {
          setSaveState('dirty');
        }
        // 保存成功后清除 Slug 冲突字段错误
        setErrors((prev) => {
          if (!prev.slug) return prev;
          const next = { ...prev };
          delete next.slug;
          return next;
        });
        return res;
      } catch (e) {
        if (e instanceof ApiError) {
          if (e.status === 401) {
            // 会话失效：apiClient 已统一清理 sn_token 并跳转登录页，这里不再留在编辑页重复失败
            return null;
          }
          // 字段级错误映射（含 409 Slug 冲突 → 「Slug 已存在」）
          const fieldMap: Record<string, string> = {};
          (e.fieldErrors || []).forEach((f) => {
            fieldMap[f.field] = f.message;
          });
          if (e.code === 'ARTICLE_SLUG_CONFLICT') fieldMap.slug = 'Slug 已存在';
          if (Object.keys(fieldMap).length) {
            setErrors((prev) => ({ ...prev, ...fieldMap }));
          }
        }
        setSaveState('error');
        if (!silent) {
          toast(e instanceof ApiError ? e.message : '保存失败，请稍后重试', 'error');
        }
        return null;
      } finally {
        savingRef.current = false;
      }
    },
    [applySaved, payload, toast],
  );

  // 字段变更 → 标记 dirty + 3 秒防抖自动保存
  const fieldsKey = JSON.stringify([title, summary, contentMd, categoryId, subCategoryId, tags, visibility, coverImageUrl, seoDescription, slug, scheduleMode, publishAtInput]);
  useEffect(() => {
    // 首次挂载不视为编辑
    if (!mountedEffectRef.current) {
      mountedEffectRef.current = true;
      return;
    }
    if (!readyRef.current) return;
    if (suppressRef.current) {
      suppressRef.current = false;
      return;
    }
    versionRef.current += 1;
    dirtyRef.current = true;
    setSaveState('dirty');
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void save('AUTOSAVE', true);
    }, 3000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [fieldsKey, save]);

  // 最长 30 秒强制保存一次
  useEffect(() => {
    const iv = setInterval(() => {
      if (dirtyRef.current && !savingRef.current) void save('AUTOSAVE', true);
    }, 30000);
    return () => clearInterval(iv);
  }, [save]);

  // 离开提醒
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  // 字数估算
  const est = useMemo(() => {
    const w = estimateWordCount(contentMd);
    return { words: w, minutes: estimateReadingMinutes(w) };
  }, [contentMd]);
  const showBackendCounts = saveState === 'saved' || saveState === 'idle';
  const shownWords = showBackendCounts && wordCount > 0 ? wordCount : est.words;
  const shownMinutes = showBackendCounts && wordCount > 0 ? readingMinutes : est.minutes;

  // ---------- 工具栏插入 ----------
  function applyText(transform: (selected: string) => { text: string; cursorBack?: number }, fallback = '文本') {
    const ta = contentRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = contentMd.slice(start, end);
    const { text } = transform(selected || fallback);
    ta.focus();
    ta.setRangeText(text, start, end, 'end');
    setContentMd(ta.value);
    requestAnimationFrame(() => {
      const pos = start + text.length;
      ta.setSelectionRange(pos, pos);
    });
  }
  function linePrefix(prefix: string) {
    const ta = contentRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const value = contentMd;
    const lineStart = value.lastIndexOf('\n', start - 1) + 1;
    const next = value.slice(0, lineStart) + prefix + value.slice(lineStart);
    setContentMd(next);
    requestAnimationFrame(() => {
      const pos = start + prefix.length;
      ta.focus();
      ta.setSelectionRange(pos, pos);
    });
  }
  function insertBlock(before: string, after: string, fallback: string) {
    const ta = contentRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = contentMd.slice(start, end) || fallback;
    const text = `\n${before}${selected}${after}\n`;
    ta.focus();
    ta.setRangeText(text, start, end, 'end');
    setContentMd(ta.value);
    const pos = start + text.length;
    requestAnimationFrame(() => ta.setSelectionRange(pos, pos));
  }

  async function onContentImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast('图片大小不能超过 5MB', 'error');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast('仅支持 JPG、PNG、WebP、GIF 图片', 'error');
      return;
    }
    try {
      const res = await uploadImage(file, 'content');
      const ta = contentRef.current;
      if (ta) {
        const start = ta.selectionStart;
        const end = ta.selectionEnd;
        const alt = contentMd.slice(start, end) || '图片描述';
        const text = `![${alt}](${res.url})`;
        ta.focus();
        ta.setRangeText(text, start, end, 'end');
        setContentMd(ta.value);
      } else {
        setContentMd((v) => `${v}\n![图片描述](${res.url})\n`);
      }
      toast('图片已插入正文', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : '图片上传失败', 'error');
    }
  }

  async function onCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast('图片大小不能超过 5MB', 'error');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      toast('仅支持 JPG、PNG、WebP、GIF 图片', 'error');
      return;
    }
    setUploadingCover(true);
    try {
      const res = await uploadImage(file, 'cover');
      setCoverImageUrl(res.url);
      toast('封面已上传', 'success');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : '封面上传失败', 'error');
    } finally {
      setUploadingCover(false);
    }
  }

  // ---------- 标签 ----------
  function addTag(raw: string) {
    const name = raw.trim().replace(/^#/, '');
    if (!name) return;
    if (name.length > 20) {
      toast('标签长度不能超过 20 个字', 'error');
      return;
    }
    if (tags.some((t) => t.toLowerCase() === name.toLowerCase())) {
      setTagInput('');
      return;
    }
    if (tags.length >= MAX_TAGS) {
      toast(`最多添加 ${MAX_TAGS} 个标签`, 'error');
      return;
    }
    setTags((prev) => [...prev, name]);
    setTagInput('');
  }

  // ---------- 存草稿 / 发布 ----------
  async function handleManualSave() {
    setManualSaving(true);
    const res = await save('MANUAL');
    setManualSaving(false);
    if (res) toast('已存为草稿', 'success');
  }

  // 返回文章管理：有未保存修改时先确认，避免防抖窗口内输入静默丢失
  function handleBack() {
    if (dirtyRef.current || savingRef.current) {
      setLeaveOpen(true);
      return;
    }
    router.push('/admin/posts');
  }

  function discardAndLeave() {
    if (timerRef.current) clearTimeout(timerRef.current);
    dirtyRef.current = false;
    versionRef.current += 1;
    setLeaveOpen(false);
    router.push('/admin/posts');
  }

  async function saveDraftAndLeave() {
    setLeaving(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    const res = await save('MANUAL');
    setLeaving(false);
    if (res) {
      dirtyRef.current = false;
      setLeaveOpen(false);
      toast('已存为草稿', 'success');
      router.push('/admin/posts');
    } else {
      // 保存失败（如必填项缺失 / Slug 冲突）：留在当前页展示错误，不丢失输入
      setLeaveOpen(false);
    }
  }

  function validateForPublish(): boolean {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title = '请填写文章标题';
    if (!contentMd.trim()) e.contentMd = '请填写文章正文';
    if (categoryId === '') e.categoryId = '请选择文章分类';
    if (subCategoryId !== '' && !subCategories.some((c) => c.id === subCategoryId)) e.subCategoryId = '子分类不属于所选专题';
    if (slug.trim() && (!SLUG_RE.test(slug.trim()) || slug.trim().length < 3 || slug.trim().length > 120)) {
      e.slug = 'Slug 仅允许小写字母、数字与连字符（3–120 位）';
    }
    if (scheduleMode === 'schedule') {
      const iso = localInputToIso(publishAtInput);
      if (!iso) e.publishAt = '请选择定时发布时间';
      else if (new Date(iso).getTime() <= Date.now()) e.publishAt = '定时发布时间必须晚于当前时间';
    }
    setErrors(e);
    if (Object.keys(e).length) {
      toast('请先完善必填项', 'error');
      const first = Object.keys(e)[0];
      const el = document.getElementById(`editor-${first}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return false;
    }
    return true;
  }

  function openPublishConfirm() {
    if (!validateForPublish()) return;
    setConfirmOpen(true);
  }

  async function handlePublish() {
    setPublishing(true);
    try {
      const body = payload();
      let id = postIdRef.current;
      if (!id) {
        const created = await createPost(body);
        id = created.id;
        setPostId(id);
        postIdRef.current = id;
        window.history.replaceState(null, '', `/admin/posts/${id}/edit`);
      } else {
        await patchPost(id, 'MANUAL', body);
      }
      const publishAt = scheduleMode === 'schedule' ? localInputToIso(publishAtInput) : null;
      const res = await publishPost(id, publishAt);
      dirtyRef.current = false;
      setConfirmOpen(false);
      setDisplayStatus(res.displayStatus);
      const msg = res.displayStatus === 'REVIEWING' ? '已提交审核' : res.displayStatus === 'SCHEDULED' ? '已设置定时发布' : '发布成功';
      toast(msg, 'success');
      router.push('/admin/posts');
    } catch (e) {
      setConfirmOpen(false);
      if (e instanceof ApiError) {
        if (e.status === 401) {
          // 会话失效：apiClient 已统一跳转登录页
          return;
        }
        const map: Record<string, string> = {};
        (e.fieldErrors || []).forEach((f) => {
          map[f.field] = f.message;
        });
        const codeMap: Record<string, string[]> = {
          ARTICLE_TITLE_REQUIRED: ['title', '请填写文章标题'],
          ARTICLE_CONTENT_REQUIRED: ['contentMd', '请填写文章正文'],
          ARTICLE_CATEGORY_REQUIRED: ['categoryId', '请选择文章分类'],
          ARTICLE_SUBCATEGORY_INVALID: ['subCategoryId', '子分类不属于所选专题'],
          ARTICLE_SCHEDULE_TIME_INVALID: ['publishAt', '定时发布时间必须晚于当前时间'],
          ARTICLE_SLUG_CONFLICT: ['slug', 'Slug 已存在'],
        };
        if (codeMap[e.code]) map[codeMap[e.code][0]] = codeMap[e.code][1];
        setErrors(map);
        toast(e.message, 'error');
      } else {
        toast('发布失败，请稍后重试', 'error');
      }
    } finally {
      setPublishing(false);
    }
  }

  async function handlePreview() {
    if (!dirtyRef.current) {
      setPreviewOpen(true);
      return;
    }
    setPreviewing(true);
    await save('AUTOSAVE', true);
    setPreviewing(false);
    setPreviewOpen(true);
  }

  const stateLabel = (() => {
    if (saveState === 'saving') return '保存中…';
    if (saveState === 'error') return '自动保存失败，点击重试';
    const when = savedAt || updatedAt;
    if (!when) return '未保存';
    return `已自动保存 · ${formatTime(when)}`;
  })();

  if (loadingPost) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-base text-body text-ink-muted">文章加载中…</div>
    );
  }
  if (loadError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-base px-4 text-center">
        <p className="text-lead text-ink-primary">{loadError}</p>
        <Button onClick={() => router.push('/admin/posts')}>返回文章管理</Button>
      </div>
    );
  }

  const summaryOver = summary.length > 60;
  const tagSuggestions = hotTags.filter((t) => !tags.some((x) => x.toLowerCase() === t.toLowerCase()) && (!tagInput.trim() || t.toLowerCase().includes(tagInput.trim().toLowerCase()))).slice(0, 6);

  const toolbarBase = 'inline-flex h-7 min-w-7 items-center justify-center gap-1 rounded-btn-sm px-2 text-body-sm text-ink-secondary transition-colors hover:bg-surface-panel hover:text-ink-primary';

  return (
    <div className="min-h-screen bg-surface-base">
      {/* 顶部栏 */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface-base/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex shrink-0 items-center gap-1.5 text-body-sm text-ink-muted hover:text-ink-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">返回文章管理</span>
            <span className="sm:hidden">返回</span>
          </button>
          <div className="flex min-w-0 flex-1 items-center justify-center">
            <button
              type="button"
              onClick={() => saveState === 'error' && void save('AUTOSAVE', true)}
              className="inline-flex max-w-full items-center gap-1.5 truncate text-caption text-ink-muted"
              title={stateLabel}
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  saveState === 'saving' ? 'animate-pulse bg-accent' : saveState === 'error' ? 'bg-status-danger' : saveState === 'dirty' || saveState === 'idle' ? 'bg-ink-faint' : 'bg-accent',
                )}
                aria-hidden
              />
              <span className="truncate">{stateLabel}</span>
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="sm" className="hidden sm:inline-flex" onClick={() => void handlePreview()} loading={previewing}>
              预览
            </Button>
            <Button variant="secondary" size="sm" className="hidden sm:inline-flex" onClick={() => void handleManualSave()} loading={manualSaving}>
              存草稿
            </Button>
            <Button size="sm" className="px-4 sm:h-10 sm:px-5 sm:text-body" onClick={openPublishConfirm}>
              <span className="hidden sm:inline">发布文章</span>
              <span className="sm:hidden">发布</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1200px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,1fr)_272px] lg:grid-cols-[minmax(0,1fr)_304px]">
          {/* 左：编辑区 */}
          <div className="min-w-0">
            <input
              id="editor-title"
              aria-label="文章标题"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="文章标题"
              className={cn(
                'w-full bg-transparent text-h-3xl font-bold text-ink-primary placeholder:text-ink-faint focus:outline-none lg:text-h-4xl',
                errors.title && 'placeholder:text-status-danger',
              )}
            />
            {errors.title && <p className="mt-1 text-caption text-status-danger">{errors.title}</p>}

            <div className="mt-4">
              <label htmlFor="editor-summary" className="sr-only">
                文章摘要
              </label>
              <Textarea
                id="editor-summary"
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="一句话摘要，会显示在文章列表与分享卡片中。建议 60 字以内，说清问题与结论。"
                className="resize-none bg-surface-card"
              />
              <p className={cn('mt-1 text-right text-caption', summaryOver ? 'text-status-danger' : 'text-ink-faint')}>
                {summary.length}/60{summaryOver ? '（超出建议长度，仍可保存与发布）' : ''}
              </p>
            </div>

            {/* 格式工具栏 */}
            <div className="mt-2 flex items-center gap-0.5 overflow-x-auto rounded-card border border-line bg-surface-card px-2 py-1.5" role="toolbar" aria-label="格式工具栏">
              <button type="button" className={toolbarBase} aria-label="加粗" title="加粗" onClick={() => applyText((s) => ({ text: `**${s}**` }))}>
                <Bold className="h-4 w-4" />
              </button>
              <button type="button" className={toolbarBase} aria-label="斜体" title="斜体" onClick={() => applyText((s) => ({ text: `*${s}*` }))}>
                <Italic className="h-4 w-4" />
              </button>
              <button type="button" className={toolbarBase} aria-label="二级标题" title="二级标题" onClick={() => linePrefix('## ')}>
                <Heading2 className="h-4 w-4" />
              </button>
              <button type="button" className={cn(toolbarBase, 'px-2.5')} onClick={() => linePrefix('> ')}>
                引用
              </button>
              <button type="button" className={cn(toolbarBase, 'px-2.5')} onClick={() => insertBlock('```\n', '\n```', '代码')}>
                代码
              </button>
              <button type="button" className={cn(toolbarBase, 'px-2.5 sm:hidden')} onClick={() => setMoreToolsOpen((v) => !v)} aria-expanded={moreToolsOpen}>
                更多
              </button>
              <button type="button" className={cn(toolbarBase, 'px-2.5', !moreToolsOpen && 'hidden sm:inline-flex')} onClick={() => applyText((s) => ({ text: `[${s}](url)` }), '链接文本')}>
                <LinkIcon className="hidden h-4 w-4 lg:block" /> 链接
              </button>
              <button type="button" className={cn(toolbarBase, 'px-2.5', !moreToolsOpen && 'hidden sm:inline-flex')} onClick={() => contentImageRef.current?.click()}>
                <ImageIcon className="hidden h-4 w-4 lg:block" /> 图片
              </button>
              <button type="button" className={cn(toolbarBase, 'px-2.5', !moreToolsOpen && 'hidden sm:inline-flex')} onClick={() => linePrefix('- ')}>
                <List className="hidden h-4 w-4 lg:block" /> 列表
              </button>
              <input ref={contentImageRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => void onContentImageChange(e)} />
            </div>

            {/* 正文编辑区 */}
            <div className="mt-3">
              <label htmlFor="editor-content" className="sr-only">
                正文（Markdown）
              </label>
              <textarea
                id="editor-content"
                ref={contentRef}
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
                    e.preventDefault();
                    applyText((s) => ({ text: `**${s}**` }));
                  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
                    e.preventDefault();
                    applyText((s) => ({ text: `*${s}*` }));
                  } else if (e.key === 'Tab') {
                    e.preventDefault();
                    const ta = e.currentTarget;
                    const s = ta.selectionStart;
                    ta.setRangeText('  ', s, ta.selectionEnd, 'end');
                    setContentMd(ta.value);
                  }
                }}
                placeholder={'正文支持 Markdown 语法，可用上方工具栏插入格式…\n\n## 小节标题\n\n在这里开始写作。\n\n```java\n// 代码块\n```\n\n> [!TIP]\n> 提示块：建议内容\n\n> [!WARNING]\n> 提示块：踩坑提示'}
                className={cn(
                  'min-h-[420px] w-full resize-y rounded-card border bg-surface-card px-5 py-5 text-body-lg leading-7 text-ink-secondary placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-brand/40 sm:min-h-[520px] sm:px-6',
                  errors.contentMd ? 'border-status-danger' : 'border-line focus:border-line-strong',
                )}
              />
              {errors.contentMd && <p className="mt-1 text-caption text-status-danger">{errors.contentMd}</p>}
            </div>

            {/* 底部统计 */}
            <p className="mt-3 text-caption text-ink-muted">
              {shownWords.toLocaleString('en-US')} 字 · 预计阅读 {shownMinutes} 分钟
              <span className="hidden sm:inline"> · 最后编辑 {updatedAt ? formatTime(updatedAt) : '--:--'}</span>
            </p>
          </div>

          {/* 右：发布设置（桌面/平板右侧面板；手机折叠面板） */}
          <aside className="min-w-0">
            {/* 手机折叠条 */}
            <button
              type="button"
              onClick={() => setMobileSettingsOpen((v) => !v)}
              aria-expanded={mobileSettingsOpen}
              className="flex w-full items-center justify-between rounded-card border border-line bg-surface-card px-4 py-3 text-body text-ink-primary sm:hidden"
            >
              <span className="font-medium">发布设置</span>
              <span className="text-body-sm text-accent">{mobileSettingsOpen ? '收起' : '展开'}</span>
            </button>

            <div
              className={cn(
                'mt-3 rounded-card border border-line bg-surface-card p-4 sm:mt-0 sm:block sm:p-5 lg:sticky lg:top-20',
                mobileSettingsOpen ? 'block' : 'hidden',
              )}
            >
              <p className="hidden text-body font-semibold text-ink-primary sm:block">发布设置</p>

              {/* 手机端操作行：预览 / 存草稿 */}
              <div className="mb-4 flex gap-2 sm:hidden">
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => void handlePreview()} loading={previewing}>
                  预览
                </Button>
                <Button variant="secondary" size="sm" className="flex-1" onClick={() => void handleManualSave()} loading={manualSaving}>
                  存草稿
                </Button>
              </div>

              <div className="space-y-4">
                {/* 分类 */}
                <div>
                  <label htmlFor="editor-categoryId" className="mb-1.5 block text-caption text-ink-muted">
                    分类
                  </label>
                  <Select
                    id="editor-categoryId"
                    value={categoryId === '' ? '' : String(categoryId)}
                    error={errors.categoryId}
                    onChange={(e) => {
                      const v = e.target.value ? Number(e.target.value) : '';
                      setCategoryId(v);
                      const t = topics.find((x) => x.id === v);
                      if (subCategoryId !== '' && (!t || !t.subCategories.some((c) => c.id === subCategoryId))) {
                        setSubCategoryId('');
                      }
                    }}
                  >
                    <option value="">请选择分类</option>
                    {topics.map((t) => (
                      <option key={t.id} value={String(t.id)}>
                        {t.name}
                      </option>
                    ))}
                  </Select>
                  {errors.categoryId && <p className="mt-1 text-caption text-status-danger">{errors.categoryId}</p>}
                </div>

                {subCategories.length > 0 && (
                  <div>
                    <label htmlFor="editor-subCategoryId" className="mb-1.5 block text-caption text-ink-muted">
                      子分类（选填）
                    </label>
                    <Select
                      id="editor-subCategoryId"
                      value={subCategoryId === '' ? '' : String(subCategoryId)}
                      error={errors.subCategoryId}
                      onChange={(e) => setSubCategoryId(e.target.value ? Number(e.target.value) : '')}
                    >
                      <option value="">不指定子分类</option>
                      {subCategories.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                    {errors.subCategoryId && <p className="mt-1 text-caption text-status-danger">{errors.subCategoryId}</p>}
                  </div>
                )}

                {/* 标签 */}
                <div>
                  <label htmlFor="editor-tag-input" className="mb-1.5 block text-caption text-ink-muted">
                    标签 <span className="text-ink-faint">（最多 {MAX_TAGS} 个）</span>
                  </label>
                  {tags.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {tags.map((t) => (
                        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-surface-panel px-2.5 py-1 text-caption text-ink-secondary">
                          {t}
                          <button type="button" aria-label={`移除标签 ${t}`} onClick={() => setTags((prev) => prev.filter((x) => x !== t))} className="rounded-full p-0.5 text-ink-muted hover:bg-white/10 hover:text-ink-primary">
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <Input
                    id="editor-tag-input"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ',') {
                        e.preventDefault();
                        addTag(tagInput);
                      } else if (e.key === 'Backspace' && !tagInput && tags.length) {
                        setTags((prev) => prev.slice(0, -1));
                      }
                    }}
                    placeholder="输入标签后回车，或从下方选择"
                  />
                  {tagSuggestions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {tagSuggestions.map((t) => (
                        <button key={t} type="button" onClick={() => addTag(t)} className="rounded-full border border-line px-2.5 py-0.5 text-caption text-ink-muted hover:border-line-strong hover:text-ink-primary">
                          + {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 可见性 */}
                <div>
                  <label htmlFor="editor-visibility" className="mb-1.5 block text-caption text-ink-muted">
                    可见性
                  </label>
                  <div className="flex items-center gap-2">
                    <Select
                      id="editor-visibility"
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value as Visibility)}
                    >
                      <option value="PUBLIC">公开</option>
                      <option value="PRIVATE">私密</option>
                    </Select>
                    <Switch checked={visibility === 'PUBLIC'} onChange={(v) => setVisibility(v ? 'PUBLIC' : 'PRIVATE')} label="公开可见性开关" />
                  </div>
                  {visibility === 'PRIVATE' && <p className="mt-1.5 text-caption text-ink-faint">私密文章即使发布也不会在公开站展示。</p>}
                </div>

                {/* 定时发布 */}
                <div>
                  <label htmlFor="editor-scheduleMode" className="mb-1.5 block text-caption text-ink-muted">
                    定时发布
                  </label>
                  <Select id="editor-scheduleMode" value={scheduleMode} onChange={(e) => setScheduleMode(e.target.value as ScheduleMode)}>
                    <option value="now">立即发布</option>
                    <option value="schedule">定时发布</option>
                  </Select>
                  {scheduleMode === 'schedule' && (
                    <div className="mt-2">
                      <Input
                        id="editor-publishAt"
                        type="datetime-local"
                        value={publishAtInput}
                        error={errors.publishAt}
                        onChange={(e) => setPublishAtInput(e.target.value)}
                        min={toLocalInput(new Date().toISOString())}
                      />
                      {errors.publishAt && <p className="mt-1 text-caption text-status-danger">{errors.publishAt}</p>}
                    </div>
                  )}
                </div>

                {/* 封面 */}
                <div>
                  <p className="mb-1.5 text-caption text-ink-muted">封面</p>
                  <CoverImage
                    src={coverImageUrl}
                    variant={coverVariant}
                    alt="封面预览"
                    className="aspect-[16/9] w-full rounded-btn border border-line"
                  />
                  <div className="mt-2 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 text-caption text-accent hover:underline disabled:opacity-60"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {uploadingCover ? '上传中…' : coverImageUrl ? '更换封面' : '上传封面'}
                    </button>
                    {coverImageUrl && (
                      <button type="button" onClick={() => setCoverImageUrl(null)} className="text-caption text-ink-muted hover:text-ink-primary">
                        移除封面
                      </button>
                    )}
                  </div>
                  <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={(e) => void onCoverChange(e)} />
                  <p className="mt-1 text-center text-micro text-ink-faint">支持 JPG / PNG / WebP / GIF，≤5MB；未上传时按主题色显示几何占位封面</p>
                </div>

                {/* SEO 摘要 */}
                <div>
                  <label htmlFor="editor-seoDescription" className="mb-1.5 block text-caption text-ink-muted">
                    SEO 摘要
                  </label>
                  <Textarea
                    id="editor-seoDescription"
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="用于搜索引擎与分享卡片摘要（留空回退使用文章摘要）"
                    className="resize-none"
                  />
                </div>

                {/* URL Slug */}
                <div>
                  <label htmlFor="editor-slug" className="mb-1.5 block text-caption text-ink-muted">
                    URL Slug
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-caption text-ink-faint">/posts/</span>
                    <Input
                      id="editor-slug"
                      value={slug}
                      error={errors.slug}
                      onChange={(e) => {
                        setSlug(e.target.value);
                        if (errors.slug) {
                          setErrors((prev) => {
                            const next = { ...prev };
                            delete next.slug;
                            return next;
                          });
                        }
                      }}
                      placeholder="留空自动生成，如 jsch-kex-negotiation"
                    />
                  </div>
                  {errors.slug && <p className="mt-1 text-caption text-status-danger">{errors.slug}</p>}
                </div>

                <p className="hidden pt-1 text-center text-caption text-ink-faint sm:block">设置将在发布时一并生效</p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* 预览弹窗 */}
      <Modal open={previewOpen} onClose={() => setPreviewOpen(false)} title="文章预览" size="lg">
        <article>
          <div className="flex items-center gap-2 text-caption text-ink-muted">
            <span className="text-accent">{selectedTopic?.name || '未分类'}</span>
            {subCategoryId !== '' && (
              <>
                <span className="text-ink-faint">·</span>
                <span>{subCategories.find((c) => c.id === subCategoryId)?.name}</span>
              </>
            )}
            <span className="text-ink-faint">·</span>
            <span>预计阅读 {shownMinutes} 分钟</span>
          </div>
          <h1 className="mt-2 break-words text-h-2xl font-bold leading-tight text-ink-primary [overflow-wrap:anywhere]">{title || '（未填写标题）'}</h1>
          {summary && <p className="mt-3 break-words text-body-lg text-ink-muted [overflow-wrap:anywhere]">{summary}</p>}
          <p className="mt-3 text-caption text-ink-faint">
            {adminUser?.displayName || '我'} · {tags.length ? tags.map((t) => `#${t}`).join(' ') : '暂无标签'}
          </p>
          <div className="mt-5 border-t border-line pt-5">
            {contentMd.trim() ? <MarkdownContent content={contentMd} /> : <p className="text-body text-ink-faint">暂无正文内容</p>}
          </div>
        </article>
      </Modal>

      {/* 发布确认 */}
      <Modal
        open={confirmOpen}
        onClose={() => !publishing && setConfirmOpen(false)}
        title="确认发布"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirmOpen(false)} disabled={publishing}>
              取消
            </Button>
            <Button onClick={() => void handlePublish()} loading={publishing}>
              确认发布
            </Button>
          </>
        }
      >
        <dl className="space-y-2.5 text-body-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">标题</dt>
            <dd className="line-clamp-1 text-right text-ink-primary">{title}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">分类</dt>
            <dd className="text-right text-ink-secondary">
              {selectedTopic?.name || '未选择'}
              {subCategoryId !== '' ? ` / ${subCategories.find((c) => c.id === subCategoryId)?.name || ''}` : ''}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">标签</dt>
            <dd className="text-right text-ink-secondary">{tags.length ? tags.join('、') : '无'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">可见性</dt>
            <dd className="text-right text-ink-secondary">{visibility === 'PUBLIC' ? '公开' : '私密'}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-ink-muted">发布时间</dt>
            <dd className="text-right text-ink-secondary">
              {scheduleMode === 'schedule' ? `定时 ${publishAtInput.replace('T', ' ')}` : '立即发布'}
            </dd>
          </div>
        </dl>
        <p className="mt-4 rounded-btn-sm bg-surface-panel px-3 py-2 text-caption text-ink-muted">
          {adminUser?.role === 'ADMIN'
            ? '你是管理员：立即发布将直接上线；设置为未来时间则进入「定时发布」，到点自动上线。'
            : '发布后文章将进入「审核中」，由管理员审核通过后上线。'}
        </p>
      </Modal>

      {/* 有未保存修改时点击返回的确认框 */}
      <Modal
        open={leaveOpen}
        onClose={() => !leaving && setLeaveOpen(false)}
        title="有尚未保存的修改"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setLeaveOpen(false)} disabled={leaving}>
              取消
            </Button>
            <Button variant="ghost" onClick={discardAndLeave} disabled={leaving}>
              放弃修改并离开
            </Button>
            <Button onClick={() => void saveDraftAndLeave()} loading={leaving}>
              保存草稿并离开
            </Button>
          </>
        }
      >
        <p className="text-body text-ink-secondary">当前修改还没有保存，直接离开将丢失这些内容。可以先保存草稿，或放弃本次修改。</p>
      </Modal>
    </div>
  );
}
