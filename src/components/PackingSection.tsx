import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Backpack,
  Check,
  CheckSquare,
  ClipboardList,
  PackageCheck,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { tripMateApi } from '../api/tripMateApi';
import type {
  PackingItemType,
  PackingStatus,
  PackingTask,
  ToastMessage,
  User,
} from '../types/models';
import { triggerCelebrationConfetti } from '../utils/confetti';
import { getInitials } from '../utils/formatters';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface PackingSectionProps {
  tripId: number;
  members: User[];
  tasks: PackingTask[];
  onRefresh: () => Promise<void>;
  onNotify: (type: ToastMessage['type'], text: string) => void;
}

export function PackingSection({
  tripId,
  members,
  tasks,
  onRefresh,
  onNotify,
}: PackingSectionProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | PackingItemType>('all');
  const [memberFilter, setMemberFilter] = useState<'all' | number>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PackingTask | null>(null);
  const [deletingTask, setDeletingTask] = useState<PackingTask | null>(null);

  const [title, setTitle] = useState('');
  const [itemType, setItemType] = useState<PackingItemType>('Oprema');
  const [assignedUserId, setAssignedUserId] = useState<string>('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const memberMap = useMemo(() => {
    const map = new Map<number, User>();
    members.forEach((m) => map.set(m.id, m));
    return map;
  }, [members]);

  const readyCount = useMemo(
    () => tasks.filter((t) => t.status === 'Spremno').length,
    [tasks],
  );
  const progressPercent = tasks.length > 0 ? Math.round((readyCount / tasks.length) * 100) : 0;
  const allReady = tasks.length > 0 && readyCount === tasks.length;

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (typeFilter !== 'all' && t.item_type !== typeFilter) return false;
      if (memberFilter !== 'all' && t.assigned_user_id !== memberFilter) return false;
      return true;
    });
  }, [tasks, typeFilter, memberFilter]);

  const openAddModal = () => {
    setEditingTask(null);
    setTitle('');
    setItemType('Oprema');
    setAssignedUserId(members[0] ? String(members[0].id) : '');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (task: PackingTask) => {
    setEditingTask(task);
    setTitle(task.title);
    setItemType(task.item_type);
    setAssignedUserId(task.assigned_user_id ? String(task.assigned_user_id) : '');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < 2) {
      setFormError('Unesite naziv stavke ili zadatka.');
      return;
    }

    const parsedAssignee = assignedUserId ? Number(assignedUserId) : null;
    setIsSubmitting(true);
    try {
      if (editingTask) {
        await tripMateApi.updatePackingTask(editingTask.id, {
          title: title.trim(),
          item_type: itemType,
          assigned_user_id: parsedAssignee,
        });
        onNotify('success', `Stavka "${title.trim()}" je ažurirana.`);
      } else {
        await tripMateApi.addPackingTask(tripId, {
          title: title.trim(),
          item_type: itemType,
          assigned_user_id: parsedAssignee,
        });
        onNotify('success', `Dodano na spisak: "${title.trim()}".`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch {
      setFormError('Spremanje nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (task: PackingTask) => {
    const nextStatus: PackingStatus = task.status === 'Čeka' ? 'Spremno' : 'Čeka';
    const willCompleteAll =
      nextStatus === 'Spremno' && readyCount + 1 === tasks.length && tasks.length > 0;

    try {
      await tripMateApi.updatePackingTask(task.id, { status: nextStatus });
      if (willCompleteAll) {
        triggerCelebrationConfetti();
        onNotify('success', 'Bravo ekipo! Sva oprema i zaduženja su spremni za put!');
      } else {
        onNotify(
          nextStatus === 'Spremno' ? 'success' : 'info',
          `"${task.title}" označeno kao ${nextStatus}.`,
        );
      }
      await onRefresh();
    } catch {
      onNotify('error', 'Promjena statusa nije uspjela.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTask) return;
    setIsSubmitting(true);
    try {
      await tripMateApi.deletePackingTask(deletingTask.id);
      onNotify('info', `Stavka "${deletingTask.title}" je uklonjena.`);
      setDeletingTask(null);
      await onRefresh();
    } catch {
      onNotify('error', 'Brisanje stavke nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Napredak ekipe */}
      <section className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm dark:border-white/12 dark:bg-[#1C174A]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#12C9B7]/15 text-[#12C9B7]">
              <PackageCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-extrabold text-[#141136] dark:text-white">
                Napredak ekipe
              </h2>
              <p className="text-xs text-[#141136]/65 dark:text-slate-300">
                {readyCount} od {tasks.length} stavki spremno za polazak
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-display text-2xl font-extrabold text-[#12C9B7] tabular-nums">
              {progressPercent}%
            </span>
            <button
              type="button"
              onClick={openAddModal}
              className="bg-sunset-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-[0_10px_22px_-6px_rgba(255,77,141,0.5)] transition-transform hover:-translate-y-0.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Dodaj stavku</span>
            </button>
          </div>
        </div>

        <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-[#141136]/8 dark:bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="h-full rounded-full bg-gradient-to-r from-[#12C9B7] via-[#FF4D8D] to-[#FF9F43]"
          />
        </div>

        {allReady && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-[#12C9B7]/40 bg-[#12C9B7]/12 px-4 py-3 text-xs font-bold text-[#0b7e72] dark:text-[#6ef0e3]">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ekipa je 100% spremna! Sva oprema i zadaci su završeni.</span>
          </div>
        )}

        {/* Filteri po tipu i članu */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all' as const, label: 'Sve stavke' },
              { id: 'Oprema' as const, label: 'Oprema' },
              { id: 'Zadatak' as const, label: 'Zadaci' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  typeFilter === tab.id
                    ? 'bg-[#12C9B7] text-[#141136]'
                    : 'bg-[#F7F5FF] text-[#141136]/70 hover:text-[#141136] dark:bg-[#141136]/65 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={memberFilter}
            onChange={(e) =>
              setMemberFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Filter po članu ekipe"
            className="rounded-xl border border-[#141136]/12 bg-[#F7F5FF] px-3 py-2 text-xs font-semibold text-[#141136] focus:border-[#12C9B7] focus:outline-none dark:border-white/12 dark:bg-[#141136]/70 dark:text-white"
          >
            <option value="all">Svi članovi ekipe</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.first_name} {m.last_name}
              </option>
            ))}
          </select>
        </div>

        {/* Lista opreme i zaduženja */}
        {filteredTasks.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#141136]/15 p-8 text-center dark:border-white/15">
            <p className="text-sm font-semibold text-[#141136]/70 dark:text-slate-300">
              Nema stavki opreme ili zaduženja za odabrani filter.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-2.5">
            {filteredTasks.map((task) => {
              const isReady = task.status === 'Spremno';
              const assignee = task.assigned_user_id
                ? memberMap.get(task.assigned_user_id)
                : undefined;

              return (
                <div
                  key={task.id}
                  className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all sm:flex-row sm:items-center ${
                    isReady
                      ? 'border-[#12C9B7]/35 bg-[#12C9B7]/[0.07] dark:bg-[#12C9B7]/[0.1]'
                      : 'border-[#141136]/10 bg-[#F7F5FF]/55 dark:border-white/10 dark:bg-[#141136]/55'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(task)}
                      aria-label={`Označi "${task.title}" kao ${isReady ? 'Čeka' : 'Spremno'}`}
                      className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition-colors cursor-pointer ${
                        isReady
                          ? 'border-[#12C9B7] bg-[#12C9B7] text-[#141136]'
                          : 'border-[#141136]/25 bg-white hover:border-[#12C9B7] dark:border-white/30 dark:bg-transparent'
                      }`}
                    >
                      {isReady && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-sm font-bold ${
                            isReady
                              ? 'text-[#0b7e72] line-through decoration-[#12C9B7]/60 dark:text-[#6ef0e3]'
                              : 'text-[#141136] dark:text-white'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            task.item_type === 'Oprema'
                              ? 'bg-[#6C4CF1]/12 text-[#5B3CE0] dark:bg-[#6C4CF1]/25 dark:text-[#DDD6FE]'
                              : 'bg-[#FF9F43]/15 text-[#b45309] dark:text-[#FF9F43]'
                          }`}
                        >
                          {task.item_type === 'Oprema' ? (
                            <Backpack className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <ClipboardList className="h-3 w-3" aria-hidden="true" />
                          )}
                          {task.item_type}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center gap-2 text-xs text-[#141136]/65 dark:text-slate-300">
                        {assignee ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <span
                              style={{ backgroundColor: assignee.avatar_color || '#12C9B7' }}
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                            >
                              {getInitials(assignee.first_name, assignee.last_name)}
                            </span>
                            {assignee.first_name} {assignee.last_name}
                          </span>
                        ) : (
                          <span>Neraspoređeno</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(task)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                        isReady
                          ? 'bg-[#12C9B7] text-[#141136]'
                          : 'bg-[#FF9F43]/18 text-[#b45309] hover:bg-[#FF9F43]/28 dark:text-[#FF9F43]'
                      }`}
                    >
                      <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{task.status}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      aria-label={`Uredi stavku ${task.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 hover:bg-[#12C9B7]/15 hover:text-[#0b7e72] dark:text-slate-300 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      aria-label={`Obriši stavku ${task.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 hover:bg-[#FF4D8D]/15 hover:text-[#FF4D8D] dark:text-slate-300 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal za dodavanje / uređivanje stavke */}
      <AnimatePresence>
        {isModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="packing-modal-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="fixed inset-0 bg-[#141136]/65 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 14 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-md rounded-3xl border border-[#141136]/12 bg-white p-6 shadow-2xl dark:border-white/15 dark:bg-[#1C174A]"
            >
              <div className="flex items-center justify-between">
                <h3
                  id="packing-modal-title"
                  className="font-display text-xl font-extrabold text-[#141136] dark:text-white"
                >
                  {editingTask ? 'Uredi stavku' : 'Nova oprema ili zadatak'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 hover:bg-[#141136]/5 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#FF4D8D]/35 bg-[#FF4D8D]/10 px-3.5 py-2.5 text-xs font-medium text-[#b91c56] dark:text-[#ffb4ce]"
                >
                  {formError}
                </div>
              )}

              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="pack-title"
                    className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                  >
                    Naziv stavke ili zadatka
                  </label>
                  <input
                    id="pack-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="npr. Ponijeti prijenosni punjač"
                    className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="pack-type"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Tip
                    </label>
                    <select
                      id="pack-type"
                      value={itemType}
                      onChange={(e) => setItemType(e.target.value as PackingItemType)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    >
                      <option value="Oprema">Oprema</option>
                      <option value="Zadatak">Zadatak</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pack-assignee"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Dodijeljeno članu
                    </label>
                    <select
                      id="pack-assignee"
                      value={assignedUserId}
                      onChange={(e) => setAssignedUserId(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    >
                      <option value="">Neraspoređeno</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.first_name} {m.last_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="rounded-xl border border-[#141136]/15 px-4 py-2.5 text-sm font-semibold text-[#141136] dark:border-white/15 dark:text-white cursor-pointer"
                  >
                    Odustani
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-sunset-gradient rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmitting
                      ? 'Spremanje...'
                      : editingTask
                        ? 'Sačuvaj izmjene'
                        : 'Dodaj stavku'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDeleteModal
        open={Boolean(deletingTask)}
        title="Obriši stavku?"
        description={
          deletingTask
            ? `Da li želiš ukloniti "${deletingTask.title}" sa zajedničke liste?`
            : ''
        }
        confirmLabel="Da, obriši"
        isSubmitting={isSubmitting}
        onCancel={() => setDeletingTask(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
