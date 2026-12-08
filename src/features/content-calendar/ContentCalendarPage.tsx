import React, { useMemo, useState } from 'react';
import { Plus, CalendarDays, Trash2, Edit3 } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { ContentPost, ContentStatus, SocialPlatform } from '../../types/crm';
import { canManageMarketing } from '../../utils/permissions';
import { Modal } from '../../components/common/Modal';

const PLATFORMS: SocialPlatform[] = ['Instagram', 'TikTok', 'LinkedIn', 'YouTube', 'X', 'Pinterest', 'Blog'];
const STATUSES: ContentStatus[] = ['Idea', 'Draft', 'In Review', 'Approved', 'Scheduled', 'Published'];

export function ContentCalendarPage() {
  const { contentPosts, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } = useCrm();
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ContentPost | null>(null);

  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<SocialPlatform>('Instagram');
  const [caption, setCaption] = useState('');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<ContentStatus>('Scheduled');

  const uid = firebaseUser?.uid || '';
  const canWrite = canManageMarketing(role);

  const filtered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return contentPosts
      .filter((p) => (platformFilter === 'ALL' ? true : p.platform === platformFilter))
      .filter((p) => (view === 'day' ? p.scheduledDate === today : true))
      .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));
  }, [contentPosts, platformFilter, view]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setPlatform('Instagram');
    setCaption('');
    setScheduledDate(new Date().toISOString().slice(0, 10));
    setStatus('Scheduled');
    setModalOpen(true);
  };

  const openEdit = (p: ContentPost) => {
    setEditing(p);
    setTitle(p.title);
    setPlatform(p.platform);
    setCaption(p.caption || '');
    setScheduledDate(p.scheduledDate);
    setStatus(p.status);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editing) {
      await updateRecord('contentPosts', editing.id, { title, platform, caption, scheduledDate, status }, 'update_content');
      notify('Content post updated');
    } else {
      await createRecord('contentPosts', {
        title: title.trim(),
        platform,
        caption,
        scheduledDate,
        status,
        ownerId: uid,
        ownerName: profile?.displayName || 'Owner',
        isDemo: false,
      }, 'create_content');
      notify('Content scheduled');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Content Calendar</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Plan, review, and schedule multi-platform social and editorial campaigns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]">
            {(['month', 'week', 'day'] as const).map((v) => (
              <button key={v} type="button" onClick={() => setView(v)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${view === v ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'}`}>
                {v}
              </button>
            ))}
          </div>
          <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs cursor-pointer">
            <option value="ALL">All Platforms</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {canWrite && (
            <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
              <Plus className="w-4 h-4" /> Create Content
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 xl:col-span-3 nexa-card p-10 text-center text-xs text-[var(--nexa-text-muted)]">
            No scheduled content items match this view.
          </div>
        ) : (
          filtered.map((post) => (
            <div key={post.id} className="nexa-card p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-bold text-[var(--nexa-primary)]">{post.platform}</span>
                  <span className="font-semibold text-[var(--nexa-text-muted)]">{post.status}</span>
                </div>
                <h3 className="text-sm font-bold text-[var(--nexa-text)]">{post.title}</h3>
                {post.caption && (
                  <p className="text-xs text-[var(--nexa-text-muted)] mt-2 line-clamp-3">{post.caption}</p>
                )}
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--nexa-border)] text-xs">
                <span className="inline-flex items-center gap-1.5 text-[var(--nexa-text-muted)] tabular-nums">
                  <CalendarDays className="w-3.5 h-3.5" /> {post.scheduledDate}
                </span>
                {canWrite && (
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => openEdit(post)} className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => deleteRecord('contentPosts', post.id, 'delete_content')} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Content Post' : 'Schedule Content'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Title *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Platform</label>
              <select value={platform} onChange={(e) => setPlatform(e.target.value as SocialPlatform)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {PLATFORMS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input type="date" required value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as ContentStatus)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Caption / Copy</label>
            <textarea rows={3} value={caption} onChange={(e) => setCaption(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">Save Content</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
