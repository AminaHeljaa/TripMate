import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Camera,
  Check,
  ExternalLink,
  ImageOff,
  MapPin,
  Plane,
  Search,
  Sparkles,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  fileToCompressedDataUrl,
  searchDestinationPhotos,
  type WikiPhotoSuggestion,
} from '../api/wikimediaApi';
import type { TripSummary } from '../types/models';
import { getDestinationGradient } from '../utils/destinationGradient';

export interface TripFormValues {
  title: string;
  destination: string;
  start_date: string;
  end_date: string;
  planned_budget: number;
  cover_image: string;
  cover_author: string;
  cover_license: string;
  cover_source_url: string;
}

interface TripFormModalProps {
  open: boolean;
  editingTrip: TripSummary | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (values: TripFormValues) => Promise<void>;
}

export function TripFormModal({
  open,
  editingTrip,
  isSubmitting,
  onClose,
  onSubmit,
}: TripFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState('');

  const [coverImage, setCoverImage] = useState('');
  const [coverAuthor, setCoverAuthor] = useState('');
  const [coverLicense, setCoverLicense] = useState('');
  const [coverSourceUrl, setCoverSourceUrl] = useState('');

  const [photos, setPhotos] = useState<WikiPhotoSuggestion[]>([]);
  const [matchedArticle, setMatchedArticle] = useState<string | null>(null);
  const [photoStatus, setPhotoStatus] = useState<'idle' | 'loading' | 'ok' | 'empty' | 'error'>('idle');
  const [photoNotice, setPhotoNotice] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      return;
    }
    if (editingTrip) {
      setTitle(editingTrip.title);
      setDestination(editingTrip.destination);
      setStartDate(editingTrip.start_date);
      setEndDate(editingTrip.end_date);
      setBudget(String(editingTrip.planned_budget));
      setCoverImage(editingTrip.cover_image || '');
      setCoverAuthor(editingTrip.cover_author || '');
      setCoverLicense(editingTrip.cover_license || '');
      setCoverSourceUrl(editingTrip.cover_source_url || '');
    } else {
      setTitle('');
      setDestination('');
      setStartDate('');
      setEndDate('');
      setBudget('');
      setCoverImage('');
      setCoverAuthor('');
      setCoverLicense('');
      setCoverSourceUrl('');
    }
    setPhotos([]);
    setMatchedArticle(null);
    setPhotoStatus('idle');
    setPhotoNotice('');
    setError('');
  }, [open, editingTrip]);

  // Pretraga slika preko Wikipedia / Wikimedia Commons API-ja isključivo na klik dugmeta
  const handleSearchPhotos = async () => {
    const trimmed = destination.trim();
    setError('');
    if (trimmed.length < 2) {
      setError('Prvo unesite naziv grada ili mjesta u polje Destinacija.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPhotoStatus('loading');
    setPhotoNotice('');
    setPhotos([]);

    try {
      const res = await searchDestinationPhotos(trimmed, controller.signal);
      if (controller.signal.aborted) return;

      setPhotos(res.photos);
      setMatchedArticle(res.matchedArticle);
      setPhotoStatus(res.status);

      if (res.status === 'empty') {
        setPhotoNotice(
          `Nema pronađenih fotografija za "${trimmed}" na Wikimedia Commonsu. Prikazat će se gradient pozadina ili možete učitati vlastitu sliku.`,
        );
      } else if (res.status === 'error') {
        setPhotoNotice(res.errorMessage || 'Pretraga slika trenutno nije uspjela.');
      }
    } catch {
      // Ignoriši otkazane zahtjeve
    }
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const dataUrl = await fileToCompressedDataUrl(file);
      setCoverImage(dataUrl);
      setCoverAuthor('Moja fotografija');
      setCoverLicense('Privatna slika');
      setCoverSourceUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Učitavanje fotografije nije uspjelo.');
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSelectWikiPhoto = (photo: WikiPhotoSuggestion) => {
    setCoverImage(photo.url);
    setCoverAuthor(photo.author);
    setCoverLicense(photo.license);
    setCoverSourceUrl(photo.sourceUrl);
  };

  const handleUseGradientOnly = () => {
    setCoverImage('');
    setCoverAuthor('');
    setCoverLicense('');
    setCoverSourceUrl('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || title.trim().length < 2) {
      setError('Unesite naziv putovanja (najmanje 2 znaka).');
      return;
    }
    if (!destination.trim()) {
      setError('Unesite destinaciju putovanja.');
      return;
    }
    if (!startDate || !endDate) {
      setError('Odaberite datum polaska i datum povratka.');
      return;
    }
    if (endDate < startDate) {
      setError('Datum povratka ne može biti prije datuma polaska.');
      return;
    }
    const parsedBudget = Number(budget);
    if (!budget.trim() || !Number.isFinite(parsedBudget) || parsedBudget < 0) {
      setError('Unesite planirani budžet od 0 KM ili više.');
      return;
    }

    try {
      await onSubmit({
        title: title.trim(),
        destination: destination.trim(),
        start_date: startDate,
        end_date: endDate,
        planned_budget: parsedBudget,
        cover_image: coverImage,
        cover_author: coverAuthor,
        cover_license: coverLicense,
        cover_source_url: coverSourceUrl,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Greška pri spremanju putovanja.');
    }
  };

  const previewGradient = getDestinationGradient(destination || title || 'TripMate');

  return (
    <AnimatePresence>
      {open && (
        <div
          className="tm-login-matched fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="trip-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#102A43]/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#102A43]/15 bg-[#FFF6E9] text-[#102A43] shadow-2xl dark:border-[#FFF6E9]/15 dark:bg-[#102A43] dark:text-[#FFF6E9]"
          >
            {/* Boarding Pass zaglavlje */}
            <div className="sticky top-0 z-20 flex items-center justify-between bg-[#102A43] px-6 py-3.5 text-[#FFF6E9] dark:bg-[#0B1E30]">
              <div className="flex items-center gap-2.5">
                <Plane className="h-4 w-4 text-[#FFC145]" aria-hidden="true" />
                <span className="font-mono-code text-xs font-bold tracking-widest uppercase">
                  {editingTrip ? 'TRIPMATE AIR · UREDI RUTU' : 'TRIPMATE AIR · NOVA DESTINACIJA'}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Zatvori prozor"
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#FFF6E9]/75 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 sm:p-7">
              <div>
                <h2
                  id="trip-modal-title"
                  className="font-display text-2xl font-extrabold text-[#102A43] dark:text-[#FFF6E9]"
                >
                  {editingTrip ? 'Uredi putovanje' : 'Novo putovanje'}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#102A43]/65 dark:text-[#FFF6E9]/70">
                  {editingTrip
                    ? 'Ažuriraj detalje, budžet i fotografiju destinacije.'
                    : 'Kreiraj putovanje i odmah dobij pozivni kod za ekipu.'}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-xl border border-[#FF6B57]/45 bg-[#FF6B57]/12 px-3.5 py-2.5 text-xs font-semibold text-[#b42c1a] dark:text-[#ffb0a5]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="trip-title"
                    className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                  >
                    Naziv putovanja
                  </label>
                  <input
                    id="trip-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="npr. Vikend na Bledu"
                    className="w-full rounded-xl border border-[#102A43]/20 bg-white px-3.5 py-2.5 text-sm font-medium text-[#102A43] placeholder-[#102A43]/35 focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trip-destination"
                    className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                  >
                    Destinacija (mjesto i država)
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <MapPin
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#FF6B57]"
                        aria-hidden="true"
                      />
                      <input
                        id="trip-destination"
                        type="text"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                        placeholder="npr. Bled, Pariz, Jajce, Tokio..."
                        className="w-full rounded-xl border border-[#102A43]/20 bg-white py-2.5 pr-3.5 pl-10 text-sm font-medium text-[#102A43] placeholder-[#102A43]/35 focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9] dark:placeholder-[#FFF6E9]/35"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleSearchPhotos}
                      disabled={photoStatus === 'loading'}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#0FA3A3] px-3.5 py-2.5 text-xs font-extrabold whitespace-nowrap text-[#102A43] shadow-xs transition-all hover:brightness-105 disabled:opacity-60"
                    >
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{photoStatus === 'loading' ? 'Tražim...' : 'Pretraži slike'}</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="trip-start-date"
                      className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                    >
                      Datum polaska
                    </label>
                    <div className="relative">
                      <Calendar
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0FA3A3]"
                        aria-hidden="true"
                      />
                      <input
                        id="trip-start-date"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-xl border border-[#102A43]/20 bg-white py-2.5 pr-3 pl-10 text-sm font-medium text-[#102A43] focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="trip-end-date"
                      className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                    >
                      Datum povratka
                    </label>
                    <div className="relative">
                      <Calendar
                        className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#FFC145]"
                        aria-hidden="true"
                      />
                      <input
                        id="trip-end-date"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full rounded-xl border border-[#102A43]/20 bg-white py-2.5 pr-3 pl-10 text-sm font-medium text-[#102A43] focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="trip-budget"
                    className="mb-1.5 block text-[11px] font-bold tracking-wider text-[#102A43]/70 uppercase dark:text-[#FFF6E9]/75"
                  >
                    Planirani budžet (KM)
                  </label>
                  <div className="relative">
                    <Wallet
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0FA3A3]"
                      aria-hidden="true"
                    />
                    <input
                      id="trip-budget"
                      type="number"
                      min="0"
                      step="0.01"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="1500"
                      className="w-full rounded-xl border border-[#102A43]/20 bg-white py-2.5 pr-12 pl-10 text-sm font-medium text-[#102A43] tabular-nums focus:border-[#0FA3A3] focus:outline-none focus:ring-3 focus:ring-[#0FA3A3]/20 dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-bold text-[#102A43]/55 dark:text-[#FFF6E9]/55">
                      KM
                    </span>
                  </div>
                </div>

                {/* Fotografija destinacije: Wikipedia / Wikimedia Commons na klik + vlastita slika */}
                <div className="rounded-2xl border border-[#102A43]/14 bg-white/80 p-4 dark:border-[#FFF6E9]/14 dark:bg-[#0B1E30]/75">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#102A43] dark:text-[#FFF6E9]">
                      <Camera className="h-4 w-4 text-[#0FA3A3]" aria-hidden="true" />
                      <span>Fotografija destinacije (Wikimedia)</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingPhoto}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#102A43]/18 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#102A43] transition-colors hover:border-[#0FA3A3] hover:text-[#0FA3A3] dark:border-[#FFF6E9]/18 dark:bg-[#102A43] dark:text-[#FFF6E9]"
                      >
                        <Upload className="h-3 w-3" aria-hidden="true" />
                        <span>{uploadingPhoto ? 'Učitavanje...' : 'Učitaj svoju sliku'}</span>
                      </button>

                      {coverImage && (
                        <button
                          type="button"
                          onClick={handleUseGradientOnly}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#102A43]/18 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#102A43]/75 hover:text-[#FF6B57] dark:border-[#FFF6E9]/18 dark:bg-[#102A43] dark:text-[#FFF6E9]/75"
                        >
                          <ImageOff className="h-3 w-3" aria-hidden="true" />
                          <span>Gradient</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Pregled odabrane fotografije + autor, licenca i izvor */}
                  <div className="relative mt-3 h-28 w-full overflow-hidden rounded-xl border border-[#102A43]/14 dark:border-[#FFF6E9]/14">
                    {coverImage ? (
                      <>
                        <img
                          src={coverImage}
                          alt={destination || 'Odabrana naslovna slika'}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#102A43]/88 via-[#102A43]/20 to-transparent" />
                        <div className="absolute right-3 bottom-2 left-3 flex flex-wrap items-end justify-between gap-2 text-[11px] text-[#FFF6E9]">
                          <div className="min-w-0">
                            <div className="truncate font-bold">
                              {coverAuthor ? `Autor: ${coverAuthor}` : destination}
                            </div>
                            {coverLicense && (
                              <div className="truncate text-[10px] text-[#FFF6E9]/80">
                                Licenca: {coverLicense}
                              </div>
                            )}
                          </div>
                          {coverSourceUrl && (
                            <a
                              href={coverSourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-bold text-[#FFF6E9] backdrop-blur-xs hover:bg-[#FFF6E9] hover:text-[#102A43]"
                            >
                              <span>Izvor</span>
                              <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </>
                    ) : (
                      <div
                        style={{ background: previewGradient }}
                        className="flex h-full w-full items-center justify-between px-4 text-[#FFF6E9]"
                      >
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-xs font-bold">
                            <Sparkles className="h-3.5 w-3.5 text-[#FFC145]" aria-hidden="true" />
                            <span>Gradient pozadina</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#FFF6E9]/85">
                            Klikni „Pretraži slike” za prijedloge sa Wikipedije ili učitaj svoju sliku.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Skeleton dok traje pretraga */}
                  {photoStatus === 'loading' && (
                    <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                      {[0, 1, 2, 3, 4, 5].map((idx) => (
                        <div
                          key={idx}
                          className="h-20 animate-pulse rounded-xl bg-[#102A43]/12 dark:bg-white/10"
                        />
                      ))}
                    </div>
                  )}

                  {/* Do 6 prijedloga sa Wikimedia Commonsa */}
                  {photoStatus === 'ok' && photos.length > 0 && (
                    <div className="mt-3">
                      {matchedArticle && (
                        <div className="mb-2 text-[11px] font-semibold text-[#102A43]/70 dark:text-[#FFF6E9]/70">
                          Članak: <span className="text-[#0FA3A3]">{matchedArticle}</span> · odaberi
                          fotografiju:
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {photos.map((photo) => {
                          const isSelected = coverImage === photo.url;
                          return (
                            <div
                              key={photo.id}
                              className={`overflow-hidden rounded-xl border-2 bg-white dark:bg-[#102A43] ${
                                isSelected
                                  ? 'border-[#0FA3A3] ring-2 ring-[#0FA3A3]/35'
                                  : 'border-[#102A43]/12 dark:border-[#FFF6E9]/12'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleSelectWikiPhoto(photo)}
                                className="relative block h-16 w-full cursor-pointer"
                              >
                                <img
                                  src={photo.thumbUrl}
                                  alt={photo.title}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-cover"
                                />
                                {isSelected && (
                                  <span className="absolute top-1.5 right-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0FA3A3] text-[#102A43]">
                                    <Check className="h-3 w-3" aria-hidden="true" />
                                  </span>
                                )}
                              </button>
                              <div className="px-2 py-1.5 text-[10px]">
                                <div className="truncate font-bold text-[#102A43] dark:text-[#FFF6E9]">
                                  {photo.author}
                                </div>
                                <div className="flex items-center justify-between gap-1 text-[#102A43]/65 dark:text-[#FFF6E9]/65">
                                  <span className="truncate">{photo.license}</span>
                                  <a
                                    href={photo.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex shrink-0 items-center gap-0.5 font-bold text-[#0FA3A3] hover:underline"
                                  >
                                    <span>Izvor</span>
                                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {photoNotice && (
                    <p className="mt-2.5 text-[11px] leading-relaxed text-[#102A43]/70 dark:text-[#FFF6E9]/70">
                      {photoNotice}
                    </p>
                  )}
                </div>

                <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-xl border border-[#102A43]/20 bg-white px-4 py-2.5 text-sm font-bold text-[#102A43] transition-colors hover:border-[#0FA3A3] dark:border-[#FFF6E9]/20 dark:bg-[#0B1E30] dark:text-[#FFF6E9]"
                  >
                    Odustani
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting || uploadingPhoto}
                    className="bg-sun-coral-gradient cursor-pointer rounded-xl px-5 py-2.5 text-sm font-extrabold text-[#102A43] shadow-[0_12px_26px_-6px_rgba(255,107,87,0.6)] transition-transform duration-200 hover:-translate-y-0.5 disabled:opacity-60"
                  >
                    {isSubmitting
                      ? 'Spremanje...'
                      : editingTrip
                        ? 'Sačuvaj izmjene'
                        : 'Kreiraj putovanje'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
