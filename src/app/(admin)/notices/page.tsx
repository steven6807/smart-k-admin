'use client';

import { useState } from 'react';
import { Megaphone, Plus, Pin, PinOff, Trash2 } from 'lucide-react';
import { useAppStore } from '@/lib/api/store';
import { useAuthStore } from '@/stores/auth-store';
import { formatDate, cn } from '@/lib/utils';
import { Notice } from '@/lib/types';
import Dialog from '@/components/ui/dialog';
import { toast } from '@/components/ui/toast';

const categoryLabels: Record<string, string> = { general: '일반', maintenance: '시설', safety: '안전', event: '행사', urgent: '긴급' };
const categoryColors: Record<string, string> = { general: 'bg-blue-100 text-blue-700', maintenance: 'bg-yellow-100 text-yellow-700', safety: 'bg-red-100 text-red-700', event: 'bg-purple-100 text-purple-700', urgent: 'bg-red-200 text-red-800' };

export default function NoticesPage() {
  const notices = useAppStore(s => s.notices);
  const addNotice = useAppStore(s => s.addNotice);
  const deleteNotice = useAppStore(s => s.deleteNotice);
  const togglePinNotice = useAppStore(s => s.togglePinNotice);
  const addAuditLog = useAppStore(s => s.addAuditLog);
  const user = useAuthStore(s => s.user);

  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'general' as Notice['category'], target: 'all' as Notice['target'] });

  const sorted = [...notices].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    return b.created_at.localeCompare(a.created_at);
  });

  function handleCreate() {
    if (!form.title || !form.content) return;
    const notice: Notice = {
      id: `n_${Date.now()}`, ...form, is_pinned: false,
      author: user?.name || 'Admin', created_at: new Date().toISOString().split('T')[0],
    };
    addNotice(notice);
    addAuditLog({ action: 'create', entity_type: 'notice', entity_id: notice.id, description: `공지 "${form.title}" 등록`, user_name: user?.name || '', user_role: user?.role || '' });
    toast('success', '공지사항이 등록되었습니다.');
    setShowNew(false);
    setForm({ title: '', content: '', category: 'general', target: 'all' });
  }

  function handleDelete(id: string, title: string) {
    deleteNotice(id);
    addAuditLog({ action: 'delete', entity_type: 'notice', entity_id: id, description: `공지 "${title}" 삭제`, user_name: user?.name || '', user_role: user?.role || '' });
    toast('info', '공지가 삭제되었습니다.');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">공지사항</h1>
          <p className="text-sm text-muted-foreground mt-1">입주민 공지 관리 ({notices.length}건)</p>
        </div>
        <button onClick={() => setShowNew(true)} className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90">
          <Plus className="w-4 h-4" />공지 작성
        </button>
      </div>

      <div className="space-y-3">
        {sorted.map(n => (
          <div key={n.id} className={cn('bg-white rounded-xl border p-5', n.is_pinned ? 'border-primary/30 bg-primary/5' : 'border-border')}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  {n.is_pinned && <Pin className="w-3.5 h-3.5 text-primary" />}
                  <span className={cn('px-2 py-0.5 rounded text-[10px] font-medium', categoryColors[n.category])}>{categoryLabels[n.category]}</span>
                  <span className="text-xs text-muted-foreground">{formatDate(n.created_at)}</span>
                  <span className="text-xs text-muted-foreground">· {n.author}</span>
                </div>
                <h3 className="text-sm font-semibold">{n.title}</h3>
                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{n.content}</p>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => togglePinNotice(n.id)} className="p-1.5 hover:bg-muted rounded" title={n.is_pinned ? '고정 해제' : '고정'}>
                  {n.is_pinned ? <PinOff className="w-4 h-4 text-primary" /> : <Pin className="w-4 h-4 text-muted-foreground" />}
                </button>
                <button onClick={() => handleDelete(n.id, n.title)} className="p-1.5 hover:bg-red-50 rounded text-muted-foreground hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={showNew} onClose={() => setShowNew(false)} title="공지사항 작성" size="md">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">분류</label>
              <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value as Notice['category'] }))}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
                <option value="general">일반</option><option value="maintenance">시설</option><option value="safety">안전</option><option value="event">행사</option><option value="urgent">긴급</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">대상</label>
              <select value={form.target} onChange={e => setForm(p => ({ ...p, target: e.target.value as Notice['target'] }))}
                className="w-full px-3 py-2 border border-border rounded-lg text-sm bg-white">
                <option value="all">전체</option><option value="floor">특정 층</option><option value="unit">특정 호실</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">제목 *</label>
            <input type="text" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
              placeholder="공지 제목" className="w-full px-3 py-2 border border-border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">내용 *</label>
            <textarea value={form.content} onChange={e => setForm(p => ({ ...p, content: e.target.value }))}
              rows={5} placeholder="공지 내용을 입력하세요..." className="w-full px-3 py-2 border border-border rounded-lg text-sm resize-none" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowNew(false)} className="px-4 py-2 text-sm text-muted-foreground">취소</button>
            <button onClick={handleCreate} disabled={!form.title || !form.content}
              className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 disabled:opacity-50">등록</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
