import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Printer, 
  Plus,
  CheckCircle2,
  Clock,
  Users,
  X,
  Loader2,
  Trash2
} from 'lucide-react';
import { collection, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO, isSameMonth, getDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const DAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

interface Event {
  id: string;
  title: string;
  description: string;
  date: any;
  type: 'service' | 'cell' | 'rehearsal' | 'other';
  ministryId: string;
  createdAt: any;
}

interface Ministry {
  id: string;
  name: string;
}

export default function CalendarView() {
  const { profile } = useAuth();
  const canManageEvents = profile?.role === 'admin' || profile?.role === 'leader';

  const [currentDate, setCurrentDate] = useState(new Date());
  const [events, setEvents] = useState<Event[]>([]);
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form State
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const [newEventType, setNewEventType] = useState<'service' | 'cell' | 'rehearsal' | 'other'>('service');
  const [newEventMinistry, setNewEventMinistry] = useState('');

  useEffect(() => {
    const unsubEvents = onSnapshot(
      query(collection(db, 'events'), orderBy('date', 'asc')),
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event));
        setEvents(data);
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'events')
    );

    const unsubMinistries = onSnapshot(
      collection(db, 'ministries'),
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name } as Ministry));
        setMinistries(data);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'ministries')
    );

    return () => {
      unsubEvents();
      unsubMinistries();
    };
  }, []);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageEvents || !newEventTitle || !newEventDate) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'events'), {
        title: newEventTitle,
        description: newEventDesc,
        date: new Date(newEventDate),
        type: newEventType,
        ministryId: newEventMinistry,
        createdAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setNewEventTitle('');
      setNewEventDesc('');
      setNewEventDate('');
      setNewEventType('service');
      setNewEventMinistry('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'events');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!canManageEvents || !window.confirm('Tem certeza que deseja excluir este evento?')) return;
    try {
      await deleteDoc(doc(db, 'events', eventId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `events/${eventId}`);
    }
  };

  // Calendar Logic
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const startDate = monthStart;
  const endDate = monthEnd;
  const dateFormat = "MMMM yyyy";
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  const startDayOfWeek = getDay(monthStart);

  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));

  const getEventsForDay = (day: Date) => {
    return events.filter(event => {
      if (!event.date) return false;
      const eventDate = event.date.toDate ? event.date.toDate() : new Date(event.date);
      return isSameDay(eventDate, day);
    });
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'service': return 'bg-primary/10 text-primary border-primary';
      case 'cell': return 'bg-green-500/10 text-green-500 border-green-500';
      case 'rehearsal': return 'bg-cyan-500/10 text-cyan-500 border-cyan-500';
      default: return 'bg-secondary/10 text-secondary-foreground border-secondary';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Calendário Geral</h1>
          <div className="flex items-center gap-4 mt-4">
            <button onClick={prevMonth} className="p-2 hover:bg-secondary rounded-full transition-colors"><ChevronLeft className="w-5 h-5" /></button>
            <p className="text-muted-foreground font-bold capitalize text-lg">{format(currentDate, dateFormat, { locale: ptBR })}</p>
            <button onClick={nextMonth} className="p-2 hover:bg-secondary rounded-full transition-colors"><ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="flex bg-secondary p-1.5 rounded-2xl border border-border/40">
          <button className="px-6 py-2.5 rounded-xl text-sm font-bold transition-all bg-card text-primary shadow-sm">Mês</button>
          <button className="px-6 py-2.5 rounded-xl text-sm font-bold transition-all text-muted-foreground hover:text-foreground">Semana</button>
          <button className="px-6 py-2.5 rounded-xl text-sm font-bold transition-all text-muted-foreground hover:text-foreground">Dia</button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Calendar Grid */}
        <div className="lg:col-span-8 bg-card rounded-3xl overflow-hidden border border-border/40 shadow-sm">
          <div className="grid grid-cols-7 bg-secondary/50 border-b border-border/40">
            {DAYS.map(day => (
              <div key={day} className="p-4 text-center text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">{day}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 min-h-[600px]">
            {/* Empty cells for padding */}
            {Array.from({ length: startDayOfWeek }).map((_, i) => (
              <div key={`empty-${i}`} className="p-2 border-r border-b border-border/40 opacity-20 bg-secondary/20"></div>
            ))}
            {days.map(day => {
              const dayEvents = getEventsForDay(day);
              const isToday = isSameDay(day, new Date());
              
              return (
                <div key={day.toString()} className={cn(
                  "p-2 border-r border-b border-border/40 min-h-[120px] transition-colors hover:bg-secondary/30",
                  isToday && "bg-primary/5 ring-2 ring-inset ring-primary/20"
                )}>
                  <div className={cn(
                    "text-right text-xs font-bold mb-2 px-1",
                    isToday ? "text-primary" : "text-muted-foreground"
                  )}>{format(day, 'd')}</div>
                  
                  <div className="space-y-1.5">
                    {dayEvents.map(event => (
                      <div 
                        key={event.id} 
                        className={cn(
                          "text-[10px] font-bold px-2 py-1.5 rounded-lg border-l-4 truncate group relative shadow-sm",
                          getEventColor(event.type)
                        )}
                        title={event.title}
                      >
                        {event.title}
                        {canManageEvents && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleDeleteEvent(event.id); }}
                            className="absolute right-1 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 text-red-500 hover:text-red-700 bg-background/80 rounded"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold tracking-tight">Próximos Eventos</h3>
            </div>
            <div className="space-y-4">
              {events.filter(e => {
                if (!e.date) return false;
                const d = e.date.toDate ? e.date.toDate() : new Date(e.date);
                return d >= new Date();
              }).slice(0, 4).map(event => {
                const eventDate = event.date.toDate ? event.date.toDate() : new Date(event.date);
                return (
                  <div key={event.id} className="bg-card p-5 rounded-2xl border-l-4 border border-border/40 hover:bg-secondary/50 transition-colors shadow-sm relative group" style={{ borderLeftColor: 'var(--primary)' }}>
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-[10px] font-black text-primary uppercase tracking-widest">
                        {format(eventDate, "EEEE, d MMM", { locale: ptBR })}
                      </span>
                      <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-1 rounded-md">
                        {format(eventDate, "HH:mm")}
                      </span>
                    </div>
                    <h4 className="font-black text-sm mb-1.5">{event.title}</h4>
                    {event.description && <p className="text-xs font-medium text-muted-foreground line-clamp-2">{event.description}</p>}
                    
                    {canManageEvents && (
                      <button 
                        onClick={() => handleDeleteEvent(event.id)}
                        className="absolute top-3 right-3 p-2 bg-red-500/10 text-red-500 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
              {events.length === 0 && (
                <div className="bg-secondary/50 rounded-2xl p-6 text-center border border-border/40">
                  <p className="text-sm font-medium text-muted-foreground">Nenhum evento programado.</p>
                </div>
              )}
            </div>
          </section>

          <div className="grid grid-cols-2 gap-4">
            {canManageEvents && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="bg-primary/10 p-5 rounded-2xl border border-primary/20 flex flex-col items-center justify-center gap-3 hover:bg-primary/20 transition-all group"
              >
                <div className="bg-primary/20 p-2 rounded-xl group-hover:scale-110 transition-transform">
                  <Plus className="w-5 h-5 text-primary" />
                </div>
                <span className="text-[10px] font-black text-primary uppercase tracking-widest">Novo Evento</span>
              </button>
            )}
            <button className="bg-secondary/50 p-5 rounded-2xl border border-border/40 flex flex-col items-center justify-center gap-3 hover:bg-secondary transition-all group">
              <div className="bg-background p-2 rounded-xl border border-border/40 group-hover:scale-110 transition-transform">
                <Printer className="w-5 h-5 text-muted-foreground" />
              </div>
              <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Imprimir</span>
            </button>
          </div>
        </div>
      </div>

      {/* Create Event Modal */}
      {isModalOpen && canManageEvents && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border/40 shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-border/40 flex items-center justify-between">
              <h2 className="text-xl font-black">Novo Evento</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors bg-secondary p-2 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Título do Evento</label>
                <input 
                  type="text" 
                  required
                  value={newEventTitle}
                  onChange={e => setNewEventTitle(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="Ex: Culto de Celebração"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Data e Hora</label>
                <input 
                  type="datetime-local" 
                  required
                  value={newEventDate}
                  onChange={e => setNewEventDate(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Tipo</label>
                  <select 
                    required
                    value={newEventType}
                    onChange={e => setNewEventType(e.target.value as any)}
                    className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer"
                  >
                    <option value="service">Culto</option>
                    <option value="cell">Célula/Pequeno Grupo</option>
                    <option value="rehearsal">Ensaio</option>
                    <option value="other">Outro</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Ministério (Opcional)</label>
                  <select 
                    value={newEventMinistry}
                    onChange={e => setNewEventMinistry(e.target.value)}
                    className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Geral (Todos)</option>
                    {ministries.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Descrição (Opcional)</label>
                <textarea 
                  value={newEventDesc}
                  onChange={e => setNewEventDesc(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all resize-none h-24"
                  placeholder="Detalhes adicionais sobre o evento..."
                />
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 px-4 rounded-2xl font-bold text-sm bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-2xl font-bold text-sm bg-primary text-white hover:brightness-110 transition-colors disabled:opacity-50 flex items-center justify-center shadow-[0_8px_20px_rgba(41,69,255,0.25)]"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Criar Evento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
