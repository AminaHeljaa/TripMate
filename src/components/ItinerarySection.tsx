import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { tripMateApi } from '../api/tripMateApi';
import type { ItineraryItem, ItineraryStatus, ToastMessage } from '../types/models';
import { formatKM } from '../utils/formatters';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface ItinerarySectionProps {
  tripId: number;
  items: ItineraryItem[];
  onRefresh: () => Promise<void>;
  onNotify: (type: ToastMessage['type'], text: string) => void;
}

export function ItinerarySection({
  tripId,
  items,
  onRefresh,
  onNotify,
}: ItinerarySectionProps) {
  const [selectedDay, setSelectedDay] = useState<number | 'all'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ItineraryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<ItineraryItem | null>(null);

  const [dayNumber, setDayNumber] = useState('1');
  const [activityTime, setActivityTime] = useState('10:00');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('0');
  const [status, setStatus] = useState<ItineraryStatus>('Planirano');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const availableDays = useMemo(() => {
    const set = new Set<number>();
    items.forEach((i) => set.add(i.day_number));
    return Array.from(set).sort((a, b) => a - b);
  }, [items]);

  const groupedByDay = useMemo(() => {
    const filtered =
      selectedDay === 'all' ? items : items.filter((i) => i.day_number === selectedDay);

    const groups = new Map<number, ItineraryItem[]>();
    filtered.forEach((item) => {
      const list = groups.get(item.day_number) ?? [];
      list.push(item);
      groups.set(item.day_number, list);
    });

    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [items, selectedDay]);

  const totalEstimated = useMemo(
    () => items.reduce((sum, i) => sum + i.estimated_cost, 0),
    [items],
  );

  const visitedCount = useMemo(
    () => items.filter((i) => i.status === 'Posjećeno').length,
    [items],
  );

  const openAddModal = () => {
    setEditingItem(null);
    setDayNumber(String(availableDays.length > 0 ? availableDays[availableDays.length - 1] : 1));
    setActivityTime('11:00');
    setTitle('');
    setLocation('');
    setEstimatedCost('0');
    setStatus('Planirano');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: ItineraryItem) => {
    setEditingItem(item);
    setDayNumber(String(item.day_number));
    setActivityTime(item.activity_time);
    setTitle(item.title);
    setLocation(item.location);
    setEstimatedCost(String(item.estimated_cost));
    setStatus(item.status);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    const parsedDay = Number(dayNumber);
    if (!Number.isFinite(parsedDay) || parsedDay < 1) {
      setFormError('Broj dana mora biti najmanje 1.');
      return;
    }
    if (title.trim().length < 2) {
      setFormError('Unesite naziv aktivnosti.');
      return;
    }
    if (!location.trim()) {
      setFormError('Unesite lokaciju aktivnosti.');
      return;
    }
    const parsedCost = Number(estimatedCost);
    if (!Number.isFinite(parsedCost) || parsedCost < 0) {
      setFormError('Procijenjena cijena ne može biti negativna.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingItem) {
        await tripMateApi.updateItineraryItem(editingItem.id, {
          day_number: parsedDay,
          activity_time: activityTime || '10:00',
          title: title.trim(),
          location: location.trim(),
          estimated_cost: parsedCost,
          status,
        });
        onNotify('success', `Aktivnost "${title.trim()}" je ažurirana.`);
      } else {
        await tripMateApi.addItineraryItem(tripId, {
          day_number: parsedDay,
          activity_time: activityTime || '10:00',
          title: title.trim(),
          location: location.trim(),
          estimated_cost: parsedCost,
          status,
        });
        onNotify('success', `Dodana aktivnost za Dan ${parsedDay}.`);
      }
      setIsModalOpen(false);
      await onRefresh();
    } catch {
      setFormError('Spremanje aktivnosti nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: ItineraryItem) => {
    const nextStatus: ItineraryStatus =
      item.status === 'Planirano' ? 'Posjećeno' : 'Planirano';
    try {
      await tripMateApi.updateItineraryItem(item.id, { status: nextStatus });
      onNotify(
        nextStatus === 'Posjećeno' ? 'success' : 'info',
        `"${item.title}" označeno kao ${nextStatus}.`,
      );
      await onRefresh();
    } catch {
      onNotify('error', 'Promjena statusa nije uspjela.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setIsSubmitting(true);
    try {
      await tripMateApi.deleteItineraryItem(deletingItem.id);
      onNotify('info', `Aktivnost "${deletingItem.title}" je uklonjena iz plana.`);
      setDeletingItem(null);
      await onRefresh();
    } catch {
      onNotify('error', 'Brisanje aktivnosti nije uspjelo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-[#141136]/10 bg-white p-6 shadow-sm dark:border-white/12 dark:bg-[#1C174A]">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <CalendarDays className="h-5 w-5 text-[#FF9F43]" aria-hidden="true" />
              <h2 className="font-display text-xl font-extrabold text-[#141136] dark:text-white">
                Plan puta po danima
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#141136]/65 dark:text-slate-300">
              {visitedCount} od {items.length} aktivnosti posjećeno · Procjena ulaznica:{' '}
              <strong className="text-[#141136] dark:text-white tabular-nums">
                {formatKM(totalEstimated)}
              </strong>
            </p>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="bg-sunset-gradient inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white shadow-[0_10px_22px_-6px_rgba(255,77,141,0.5)] transition-transform hover:-translate-y-0.5 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Dodaj aktivnost</span>
          </button>
        </div>

        {/* Filter po danima */}
        {availableDays.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedDay('all')}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                selectedDay === 'all'
                  ? 'bg-[#12C9B7] text-[#141136]'
                  : 'bg-[#F7F5FF] text-[#141136]/70 hover:text-[#141136] dark:bg-[#141136]/65 dark:text-slate-300'
              }`}
            >
              Svi dani ({items.length})
            </button>
            {availableDays.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  selectedDay === day
                    ? 'bg-[#12C9B7] text-[#141136]'
                    : 'bg-[#F7F5FF] text-[#141136]/70 hover:text-[#141136] dark:bg-[#141136]/65 dark:text-slate-300'
                }`}
              >
                Dan {day}
              </button>
            ))}
          </div>
        )}

        {/* Vertikalna vremenska linija */}
        {groupedByDay.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#141136]/15 p-8 text-center dark:border-white/15">
            <p className="text-sm font-semibold text-[#141136]/70 dark:text-slate-300">
              Plan puta je još prazan. Dodajte prvu lokaciju ili izlet za ekipu!
            </p>
          </div>
        ) : (
          <div className="mt-7 space-y-8">
            {groupedByDay.map(([day, dayItems]) => (
              <div key={day}>
                <div className="mb-4 flex items-center gap-3">
                  <span className="bg-sunset-gradient inline-flex items-center rounded-xl px-3.5 py-1 text-xs font-extrabold text-white shadow-xs">
                    Dan {day}
                  </span>
                  <div className="h-px flex-1 bg-[#141136]/10 dark:bg-white/12" />
                </div>

                <div className="relative ml-3 space-y-4 border-l-2 border-[#12C9B7]/35 pl-6">
                  {dayItems.map((item) => {
                    const isVisited = item.status === 'Posjećeno';
                    return (
                      <div
                        key={item.id}
                        className={`relative rounded-2xl border p-4 transition-all ${
                          isVisited
                            ? 'border-[#12C9B7]/35 bg-[#12C9B7]/[0.07] dark:bg-[#12C9B7]/[0.1]'
                            : 'border-[#141136]/10 bg-[#F7F5FF]/60 dark:border-white/10 dark:bg-[#141136]/55'
                        }`}
                      >
                        {/* Tačka na vremenskoj liniji */}
                        <span
                          aria-hidden="true"
                          className={`absolute top-5 -left-[33px] h-4 w-4 rounded-full border-2 border-white dark:border-[#1C174A] ${
                            isVisited ? 'bg-[#12C9B7]' : 'bg-[#FF4D8D]'
                          }`}
                        />

                        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono-code inline-flex items-center gap-1 rounded-lg bg-white px-2 py-0.5 text-xs font-bold text-[#141136] shadow-2xs dark:bg-[#1C174A] dark:text-[#12C9B7]">
                                <Clock className="h-3 w-3 text-[#FF9F43]" aria-hidden="true" />
                                {item.activity_time}
                              </span>
                              <h3
                                className={`text-base font-extrabold ${
                                  isVisited
                                    ? 'text-[#0b7e72] line-through decoration-[#12C9B7]/60 dark:text-[#6ef0e3]'
                                    : 'text-[#141136] dark:text-white'
                                }`}
                              >
                                {item.title}
                              </h3>
                            </div>

                            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#141136]/65 dark:text-slate-300">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5 text-[#FF4D8D]" aria-hidden="true" />
                                {item.location}
                              </span>
                              <span className="font-semibold tabular-nums">
                                {item.estimated_cost > 0
                                  ? `Ulaznica: ${formatKM(item.estimated_cost)}`
                                  : 'Besplatno'}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(item)}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                                isVisited
                                  ? 'bg-[#12C9B7] text-[#141136]'
                                  : 'border border-[#141136]/15 bg-white text-[#141136] hover:border-[#12C9B7] dark:border-white/15 dark:bg-white/10 dark:text-white'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{item.status}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Uredi aktivnost ${item.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 hover:bg-[#12C9B7]/15 hover:text-[#0b7e72] dark:text-slate-300 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingItem(item)}
                              aria-label={`Obriši aktivnost ${item.title}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#141136]/60 hover:bg-[#FF4D8D]/15 hover:text-[#FF4D8D] dark:text-slate-300 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal za dodavanje / uređivanje aktivnosti */}
      <AnimatePresence>
        {isModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="itinerary-modal-title"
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
                  id="itinerary-modal-title"
                  className="font-display text-xl font-extrabold text-[#141136] dark:text-white"
                >
                  {editingItem ? 'Uredi aktivnost' : 'Nova aktivnost'}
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="itin-day"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Dan putovanja
                    </label>
                    <input
                      id="itin-day"
                      type="number"
                      min="1"
                      max="60"
                      value={dayNumber}
                      onChange={(e) => setDayNumber(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] tabular-nums focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="itin-time"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Vrijeme
                    </label>
                    <input
                      id="itin-time"
                      type="time"
                      value={activityTime}
                      onChange={(e) => setActivityTime(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="itin-title"
                    className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                  >
                    Naziv lokacije / aktivnosti
                  </label>
                  <input
                    id="itin-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="npr. Izlet na Skywalk Biokovo"
                    className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="itin-location"
                    className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                  >
                    Adresa / mjesto
                  </label>
                  <input
                    id="itin-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="npr. Park prirode Biokovo"
                    className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="itin-cost"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Procijenjena cijena (KM)
                    </label>
                    <input
                      id="itin-cost"
                      type="number"
                      min="0"
                      step="1"
                      value={estimatedCost}
                      onChange={(e) => setEstimatedCost(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3.5 py-2.5 text-sm text-[#141136] tabular-nums focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="itin-status"
                      className="block text-xs font-semibold text-[#141136] dark:text-slate-200"
                    >
                      Status
                    </label>
                    <select
                      id="itin-status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ItineraryStatus)}
                      className="mt-1.5 w-full rounded-xl border border-[#141136]/15 bg-[#F7F5FF]/70 px-3 py-2.5 text-sm text-[#141136] focus:border-[#12C9B7] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#141136]/65 dark:text-white"
                    >
                      <option value="Planirano">Planirano</option>
                      <option value="Posjećeno">Posjećeno</option>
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
                      : editingItem
                        ? 'Sačuvaj izmjene'
                        : 'Dodaj u plan'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDeleteModal
        open={Boolean(deletingItem)}
        title="Obriši aktivnost?"
        description={
          deletingItem
            ? `Da li želiš ukloniti "${deletingItem.title}" iz plana puta za Dan ${deletingItem.day_number}?`
            : ''
        }
        confirmLabel="Da, obriši"
        isSubmitting={isSubmitting}
        onCancel={() => setDeletingItem(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
