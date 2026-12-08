import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, CheckCircle2, Circle, Calendar, ListTodo, Trash2, Edit3 } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { CrmTask, PriorityLevel, TaskStatus } from '../../types/crm';
import { taskSchema } from '../../utils/validation';
import { canManageTasks } from '../../utils/permissions';
import { Modal } from '../../components/common/Modal';

type TaskFormValues = z.infer<typeof taskSchema>;

const TASK_STATUSES: TaskStatus[] = ['To Do', 'In Progress', 'Completed', 'Overdue'];
const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High', 'Urgent'];

export function TasksPage({ defaultView = 'tasks' }: { defaultView?: 'tasks' | 'calendar' }) {
  const { tasks, contentPosts, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } =
    useCrm();
  const [searchParams] = useSearchParams();
  const [view, setView] = useState<'tasks' | 'calendar'>(defaultView);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editing, setEditing] = useState<CrmTask | null>(null);

  const uid = firebaseUser?.uid || '';
  const canWrite = canManageTasks(role);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema) as never,
    defaultValues: {
      title: '',
      description: '',
      dueDate: new Date().toISOString().slice(0, 10),
      priority: 'Medium',
      status: 'To Do',
      relatedType: 'General',
      relatedName: '',
    },
  });

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => (statusFilter === 'ALL' ? true : t.status === statusFilter))
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }, [tasks, statusFilter]);

  const calendarGrouped = useMemo(() => {
    const map: Record<string, { kind: 'Task' | 'Content'; title: string; status: string; priority?: string }[]> = {};
    tasks.forEach((t) => {
      const d = t.dueDate || 'Unscheduled';
      if (!map[d]) map[d] = [];
      map[d].push({ kind: 'Task', title: t.title, status: t.status, priority: t.priority });
    });
    contentPosts.forEach((p) => {
      const d = p.scheduledDate || 'Unscheduled';
      if (!map[d]) map[d] = [];
      map[d].push({ kind: 'Content', title: `${p.platform}: ${p.title}`, status: p.status });
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [tasks, contentPosts]);

  const openCreate = () => {
    setEditing(null);
    reset({
      title: '',
      description: '',
      dueDate: new Date().toISOString().slice(0, 10),
      priority: 'Medium',
      status: 'To Do',
      relatedType: 'General',
      relatedName: '',
    });
    setModalOpen(true);
  };

  const openEdit = (t: CrmTask) => {
    setEditing(t);
    reset({
      title: t.title,
      description: t.description || '',
      dueDate: t.dueDate,
      priority: t.priority,
      status: t.status,
      relatedType: t.relatedType || 'General',
      relatedName: t.relatedName || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: TaskFormValues) => {
    if (editing) {
      await updateRecord('tasks', editing.id, values, 'update_task');
      notify('Task updated');
    } else {
      await createRecord('tasks', {
        ...values,
        assigneeId: uid,
        assigneeName: profile?.displayName || 'Assignee',
        isDemo: false,
      }, 'create_task');
      notify('Task created');
    }
    setModalOpen(false);
  };

  const toggleComplete = async (t: CrmTask) => {
    const next: TaskStatus = t.status === 'Completed' ? 'To Do' : 'Completed';
    await updateRecord('tasks', t.id, { status: next }, 'toggle_task_status');
    notify(`Task marked ${next}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">
            {view === 'tasks' ? 'Tasks & Follow-Ups' : 'Productivity Calendar'}
          </h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Manage deadlines, sales follow-ups, meetings, and campaign milestones.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]">
            <button type="button" onClick={() => setView('tasks')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${view === 'tasks' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'}`}>
              <ListTodo className="w-3.5 h-3.5" /> Tasks
            </button>
            <button type="button" onClick={() => setView('calendar')} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${view === 'calendar' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'}`}>
              <Calendar className="w-3.5 h-3.5" /> Calendar
            </button>
          </div>
          {canWrite && (
            <button type="button" onClick={openCreate} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
              <Plus className="w-4 h-4" /> New Task
            </button>
          )}
        </div>
      </div>

      {view === 'tasks' ? (
        <>
          <div className="nexa-card p-4 flex flex-wrap items-center gap-2">
            {(['ALL', ...TASK_STATUSES] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  statusFilter === s
                    ? 'bg-[#FCE7F3] text-[#BE185D] dark:bg-pink-900/50 dark:text-pink-200'
                    : 'bg-[var(--nexa-bg)] text-[var(--nexa-text-muted)]'
                }`}
              >
                {s === 'ALL' ? `All (${tasks.length})` : s}
              </button>
            ))}
          </div>

          <div className="nexa-card divide-y divide-[var(--nexa-border)]">
            {filtered.map((t) => (
              <div key={t.id} className="p-4 flex items-center justify-between gap-4 hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    disabled={!canWrite}
                    onClick={() => toggleComplete(t)}
                    className="mt-0.5 text-[var(--nexa-primary)] cursor-pointer disabled:opacity-40"
                    aria-label="Toggle task complete"
                  >
                    {t.status === 'Completed' ? <CheckCircle2 className="w-4.5 h-4.5 text-[#16A36A]" /> : <Circle className="w-4.5 h-4.5" />}
                  </button>
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold ${t.status === 'Completed' ? 'line-through text-[var(--nexa-text-muted)]' : 'text-[var(--nexa-text)]'}`}>
                      {t.title}
                    </p>
                    <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
                      {t.relatedType || 'General'} {t.relatedName ? `· ${t.relatedName}` : ''} · Due {t.dueDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs">
                  <span className={`font-semibold ${t.priority === 'Urgent' ? 'text-[#EF4444]' : t.priority === 'High' ? 'text-[#D97706]' : 'text-[var(--nexa-text-muted)]'}`}>
                    {t.priority}
                  </span>
                  <span className={`font-semibold ${t.status === 'Overdue' ? 'text-[#EF4444]' : t.status === 'Completed' ? 'text-[#16A36A]' : 'text-[var(--nexa-primary)]'}`}>
                    {t.status}
                  </span>
                  {canWrite && (
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => openEdit(t)} className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer" title="Edit"><Edit3 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => deleteRecord('tasks', t.id, 'delete_task')} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {calendarGrouped.map(([dateStr, items]) => (
            <div key={dateStr} className="nexa-card p-4 space-y-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--nexa-border)]">
                <span className="text-xs font-extrabold text-[var(--nexa-deep)] tabular-nums">{dateStr}</span>
                <span className="text-[11px] text-[var(--nexa-text-muted)]">{items.length} item(s)</span>
              </div>
              {items.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                  <span className="font-bold text-[var(--nexa-primary)] mr-1.5">{item.kind}</span>
                  <span className="font-medium text-[var(--nexa-text)]">{item.title}</span>
                  <p className="text-[11px] text-[var(--nexa-text-muted)] mt-0.5">Status: {item.status}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Task' : 'Create Task'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Task Title *</label>
            <input {...register('title')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            {errors.title && <p className="text-[11px] text-red-500 mt-1">{errors.title.message}</p>}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Due Date *</label>
              <input type="date" {...register('dueDate')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select {...register('priority')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select {...register('status')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {TASK_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Related Entity</label>
              <select {...register('relatedType')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {['General', 'Lead', 'Contact', 'Company', 'Deal', 'Campaign'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Related Record Name</label>
              <input {...register('relatedName')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea rows={2} {...register('description')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">Save Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
