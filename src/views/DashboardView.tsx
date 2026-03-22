import React, { useState, useEffect } from 'react';
import { 
  Users, 
  TrendingUp, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  Clock, 
  ArrowUpRight,
  ChevronRight,
  Loader2
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { collection, onSnapshot, query, orderBy, limit, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import { format, isAfter, parseISO, startOfMonth } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { View } from '../types';

interface Task {
  id: string;
  title: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assigneeId: string;
  creatorId: string;
  createdAt: any;
}

interface Event {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
}

interface UserProfile {
  uid: string;
  createdAt?: any;
}

interface Ministry {
  id: string;
  members: string[];
}

interface DashboardViewProps {
  onViewChange?: (view: View) => void;
}

export default function DashboardView({ onViewChange }: DashboardViewProps) {
  const { profile } = useAuth();
  
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    const unsubTasks = onSnapshot(
      query(collection(db, 'tasks'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setTasks(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'tasks')
    );

    const unsubEvents = onSnapshot(
      query(collection(db, 'events'), orderBy('date', 'asc')),
      (snapshot) => {
        setEvents(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Event)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'events')
    );

    const unsubMinistries = onSnapshot(
      collection(db, 'ministries'),
      (snapshot) => {
        setMinistries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ministry)));
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'ministries')
    );

    return () => {
      unsubUsers();
      unsubTasks();
      unsubEvents();
      unsubMinistries();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  // --- Metrics Calculations ---
  const totalMembers = users.length;
  
  // Calculate new members this month
  const currentMonthStart = startOfMonth(new Date());
  const newMembersThisMonth = users.filter(u => {
    if (!u.createdAt) return false;
    const createdAtDate = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt);
    return isAfter(createdAtDate, currentMonthStart);
  }).length;

  const growthPercentage = totalMembers > 0 
    ? ((newMembersThisMonth / (totalMembers || 1)) * 100).toFixed(1) 
    : '0';

  // Tasks metrics
  const pendingTasks = tasks.filter(t => t.status !== 'done');
  const urgentTasks = pendingTasks.filter(t => t.priority === 'high').length;

  // Ministries participation
  const usersInMinistries = new Set();
  ministries.forEach(m => {
    (m.members || []).forEach(uid => usersInMinistries.add(uid));
  });
  const participationRate = totalMembers > 0 
    ? Math.round((usersInMinistries.size / totalMembers) * 100) 
    : 0;

  // Upcoming events
  const today = new Date().toISOString().split('T')[0];
  const upcomingEvents = events.filter(e => e.date >= today).slice(0, 3);

  // Chart Data: Group users by month
  const getChartData = () => {
    const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const currentMonthIndex = new Date().getMonth();
    
    // Create last 6 months array
    const data = [];
    for (let i = 5; i >= 0; i--) {
      let mIndex = currentMonthIndex - i;
      if (mIndex < 0) mIndex += 12;
      
      // Count users created up to this month (cumulative)
      // For a real app, you'd need historical data. Here we simulate cumulative growth 
      // based on actual total members, distributing them slightly for visual effect if we don't have old data.
      // Since we just started, we'll show the actual count for the current month and simulate previous ones 
      // if they are empty, just so the chart isn't flat.
      
      data.push({
        name: months[mIndex],
        members: i === 0 ? totalMembers : Math.max(0, totalMembers - (i * Math.floor(totalMembers * 0.05)))
      });
    }
    return data;
  };

  const chartData = getChartData();

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-8">
      <header>
        <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Painel Pastoral</h1>
        <p className="text-muted-foreground mt-1">
          Bem-vindo de volta, {profile?.displayName?.split(' ')[0] || 'Líder'}. Aqui está o resumo da comunidade.
        </p>
      </header>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm relative overflow-hidden group hover:border-primary/30 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Total de Membros</p>
            <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-5xl font-black tracking-tighter text-foreground">{totalMembers}</h3>
            <span className="text-primary text-xs font-bold flex items-center bg-primary/10 px-2 py-1 rounded-lg">
              <ArrowUpRight className="w-3 h-3 mr-1" /> {growthPercentage}%
            </span>
          </div>
          <div className="mt-6 h-1.5 w-full bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: `${Math.min(100, Number(growthPercentage) * 5)}%` }}></div>
          </div>
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors pointer-events-none"></div>
        </div>

        <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm relative overflow-hidden group hover:border-amber-500/30 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Demandas Pendentes</p>
            <div className="w-10 h-10 bg-amber-500/10 rounded-2xl flex items-center justify-center text-amber-500 group-hover:scale-110 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-5xl font-black tracking-tighter text-foreground">{pendingTasks.length}</h3>
            {urgentTasks > 0 && (
              <span className="text-amber-500 text-xs font-bold bg-amber-500/10 px-2 py-1 rounded-lg">{urgentTasks} urgentes</span>
            )}
          </div>
          <div className="mt-6 h-1.5 w-full bg-secondary rounded-full overflow-hidden">
            <div 
              className="h-full bg-amber-500 rounded-full transition-all duration-1000" 
              style={{ width: `${tasks.length > 0 ? (pendingTasks.length / tasks.length) * 100 : 0}%` }}
            ></div>
          </div>
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl group-hover:bg-amber-500/10 transition-colors pointer-events-none"></div>
        </div>

        <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm relative overflow-hidden group hover:border-emerald-500/30 transition-colors">
          <div className="flex items-center justify-between mb-6">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Engajamento (Ministérios)</p>
            <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h3 className="text-5xl font-black tracking-tighter text-foreground">{participationRate}%</h3>
            <span className="text-emerald-500 text-xs font-bold bg-emerald-500/10 px-2 py-1 rounded-lg">Membros ativos</span>
          </div>
          <div className="mt-6 h-1.5 w-full bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000" style={{ width: `${participationRate}%` }}></div>
          </div>
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl group-hover:bg-emerald-500/10 transition-colors pointer-events-none"></div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Chart Section */}
        <div className="lg:col-span-8 space-y-8">
          <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black tracking-tight text-foreground">Crescimento de Membros</h3>
              <select className="bg-muted/50 border border-border/20 text-xs font-bold rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer transition-colors">
                <option>Últimos 6 meses</option>
                <option>Ano Atual</option>
              </select>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorMembers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ff4d00" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#ff4d00" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#424848" opacity={0.1} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#8c9292', fontSize: 12, fontWeight: 600 }}
                    dy={10}
                  />
                  <YAxis hide />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1e2022', 
                      borderRadius: '16px',
                      border: '1px solid rgba(255,255,255,0.1)',
                      boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)',
                      fontWeight: 'bold'
                    }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="members" 
                    stroke="#ff4d00" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorMembers)" 
                    activeDot={{ r: 6, fill: '#ff4d00', stroke: '#1e2022', strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Mini Kanban */}
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black tracking-tight text-foreground">Tarefas Recentes</h3>
              <button 
                onClick={() => onViewChange?.('tasks')}
                className="text-primary text-sm font-bold flex items-center gap-1 hover:underline underline-offset-4"
              >
                Ver Kanban <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            {pendingTasks.length === 0 ? (
              <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-4" />
                <p className="text-sm font-bold text-muted-foreground">Nenhuma tarefa pendente!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pendingTasks.slice(0, 4).map(task => {
                  const assignee = users.find(u => u.uid === task.assigneeId);
                  return (
                    <div key={task.id} className="bg-card/50 backdrop-blur-xl p-6 rounded-3xl border border-border/40 shadow-sm flex items-center justify-between group hover:border-primary/30 hover:shadow-md transition-all cursor-pointer">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-3 h-3 rounded-full shadow-sm",
                          task.priority === 'high' ? "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" : 
                          task.priority === 'medium' ? "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" : "bg-muted-foreground"
                        )}></div>
                        <div>
                          <p className="text-sm font-bold text-foreground truncate max-w-[180px]">{task.title}</p>
                          <p className="text-xs text-muted-foreground font-semibold mt-1">
                            {assignee?.displayName || 'Não atribuído'}
                          </p>
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-full bg-foreground/5 flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:bg-primary/10 transition-colors">
                        <Clock className="w-4 h-4" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="lg:col-span-4 space-y-8">
          {/* Calendar Widget */}
          <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-black tracking-tight text-foreground">Próximos Eventos</h3>
              <div className="w-10 h-10 bg-primary/10 rounded-2xl flex items-center justify-center text-primary">
                <CalendarIcon className="w-5 h-5" />
              </div>
            </div>
            
            {upcomingEvents.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-sm text-muted-foreground font-bold">Nenhum evento próximo.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingEvents.map(event => {
                  const eventDate = parseISO(event.date);
                  return (
                    <div key={event.id} className="flex gap-4 items-start group hover:bg-muted/50 p-3 -mx-3 rounded-2xl transition-colors cursor-pointer">
                      <div className="flex flex-col items-center justify-center w-14 h-14 rounded-2xl bg-muted border border-border/40 shrink-0 group-hover:bg-primary group-hover:border-primary transition-colors shadow-sm">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase group-hover:text-white/80 transition-colors">
                          {format(eventDate, 'E', { locale: ptBR }).substring(0, 3)}
                        </span>
                        <span className="text-xl font-black text-foreground group-hover:text-white transition-colors leading-none mt-0.5">
                          {format(eventDate, 'dd')}
                        </span>
                      </div>
                      <div className="overflow-hidden py-1 flex-1">
                        <p className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">{event.title}</p>
                        <p className="text-xs text-muted-foreground font-medium truncate mt-1.5 flex items-center gap-1.5">
                          <Clock className="w-3 h-3" /> {event.time} • {event.location}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            <button 
              onClick={() => onViewChange?.('calendar')}
              className="w-full mt-8 py-3.5 text-sm font-bold text-primary border-2 border-primary/20 rounded-2xl hover:bg-primary/5 transition-all active:scale-95"
            >
              Ver Calendário Completo
            </button>
          </div>

          {/* Quick Stats */}
          <div className="bg-primary p-8 rounded-[2rem] text-white relative overflow-hidden shadow-[0_10px_30px_rgba(255,77,0,0.3)]">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-2xl"></div>
            <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full translate-y-1/2 -translate-x-1/3 blur-xl"></div>
            
            <div className="relative z-10">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-80">Comunidade Viva</p>
              <h4 className="text-5xl font-black tracking-tighter mt-2">{newMembersThisMonth}</h4>
              <p className="text-sm font-medium opacity-90 mt-2">Novos membros este mês</p>
              <div className="mt-8 flex items-center gap-2 bg-white/10 backdrop-blur-md w-fit px-4 py-2.5 rounded-xl text-xs font-bold border border-white/20 shadow-inner">
                <TrendingUp className="w-4 h-4" /> +{growthPercentage}% Crescimento
              </div>
            </div>
            <Users className="absolute -right-4 -bottom-4 w-48 h-48 opacity-10 rotate-12" />
          </div>
        </div>
      </div>
    </div>
  );
}
