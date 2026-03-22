import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  Users, 
  Calendar as CalendarIcon, 
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Loader2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { collection, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { cn } from '../lib/utils';
import { startOfMonth, isAfter, format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';

interface Ministry {
  id: string;
  name: string;
  members: string[];
}

interface UserProfile {
  uid: string;
  createdAt?: any;
}

interface ServiceReport {
  id: string;
  name: string;
  date: any;
  attendanceInPerson: number;
  attendanceOnline: number;
  createdAt: any;
}

const COLORS = ['#ff4d00', '#3a4c4d', '#ffb59e', '#1a1c1e', '#00bfa5', '#6200ea'];

export default function PerformanceView() {
  const { profile } = useAuth();
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [serviceReports, setServiceReports] = useState<ServiceReport[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reportName, setReportName] = useState('Culto de Domingo');
  const [reportDate, setReportDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [attendanceInPerson, setAttendanceInPerson] = useState('');
  const [attendanceOnline, setAttendanceOnline] = useState('');

  const canManageReports = profile?.role === 'admin' || profile?.role === 'leader';

  useEffect(() => {
    const unsubMinistries = onSnapshot(
      collection(db, 'ministries'),
      (snapshot) => {
        setMinistries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ministry)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'ministries')
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    const unsubReports = onSnapshot(
      collection(db, 'service_reports'),
      (snapshot) => {
        setServiceReports(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ServiceReport)));
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'service_reports')
    );

    return () => {
      unsubMinistries();
      unsubUsers();
      unsubReports();
    };
  }, []);

  const handleCreateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportName.trim() || !reportDate || !profile) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'service_reports'), {
        name: reportName.trim(),
        date: new Date(reportDate),
        attendanceInPerson: parseInt(attendanceInPerson) || 0,
        attendanceOnline: parseInt(attendanceOnline) || 0,
        createdBy: profile.uid,
        createdAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setReportName('Culto de Domingo');
      setReportDate(format(new Date(), 'yyyy-MM-dd'));
      setAttendanceInPerson('');
      setAttendanceOnline('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'service_reports');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  // --- Real Data Calculations ---
  
  // Ministry Distribution
  const ministryData = ministries
    .map(m => ({
      name: m.name,
      value: m.members?.length || 0
    }))
    .filter(m => m.value > 0)
    .sort((a, b) => b.value - a.value);

  const totalVolunteers = ministryData.reduce((acc, curr) => acc + curr.value, 0);

  // User Metrics
  const totalMembers = users.length;
  const currentMonthStart = startOfMonth(new Date());
  
  const newMembersThisMonth = users.filter(u => {
    if (!u.createdAt) return false;
    const createdAtDate = u.createdAt?.toDate ? u.createdAt.toDate() : new Date(u.createdAt);
    return isAfter(createdAtDate, currentMonthStart);
  }).length;

  const usersInMinistries = new Set();
  ministries.forEach(m => {
    (m.members || []).forEach(uid => usersInMinistries.add(uid));
  });
  
  const engagementRate = totalMembers > 0 
    ? Math.round((usersInMinistries.size / totalMembers) * 100) 
    : 0;

  // Service Reports Data
  const sortedReports = [...serviceReports].sort((a, b) => {
    const dateA = a.date?.toDate ? a.date.toDate() : new Date(a.date);
    const dateB = b.date?.toDate ? b.date.toDate() : new Date(b.date);
    return dateA.getTime() - dateB.getTime();
  });

  const attendanceData = sortedReports.slice(-10).map(report => {
    const date = report.date?.toDate ? report.date.toDate() : new Date(report.date);
    return {
      name: format(date, 'dd/MM'),
      presencial: report.attendanceInPerson || 0,
      online: report.attendanceOnline || 0,
      fullName: report.name
    };
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Métricas de <span className="text-primary">Desempenho</span></h1>
          <p className="text-muted-foreground mt-1 font-medium">Análise detalhada de engajamento, frequência e crescimento ministerial.</p>
        </div>
        {canManageReports && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-primary text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:brightness-110 transition-all active:scale-95 shadow-lg shadow-primary/20"
          >
            Registrar Culto
          </button>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Chart (Real Attendance) */}
        <div className="lg:col-span-2 bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-black tracking-tight text-foreground">Frequência nos Cultos</h3>
              <p className="text-xs font-medium text-muted-foreground mt-1">Comparativo entre presencial e online (últimos 10 cultos)</p>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_10px_rgba(255,77,0,0.5)]"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Presencial</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-secondary shadow-[0_0_10px_rgba(58,76,77,0.5)]"></div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Online</span>
              </div>
            </div>
          </div>
          <div className="h-[350px] w-full">
            {attendanceData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center">
                <p className="text-sm text-muted-foreground font-bold">Nenhum culto registrado ainda.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={attendanceData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#424848" opacity={0.1} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#8c9292', fontSize: 12, fontWeight: 600 }}
                    dy={10}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#8c9292', fontSize: 12, fontWeight: 600 }} 
                    dx={-10}
                  />
                  <Tooltip 
                    cursor={{ fill: 'rgba(255, 77, 0, 0.05)' }}
                    contentStyle={{ backgroundColor: '#1e2022', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)' }}
                    labelFormatter={(label, payload) => {
                      if (payload && payload.length > 0) {
                        return <span className="font-bold text-foreground">{payload[0].payload.fullName}</span>;
                      }
                      return label;
                    }}
                    itemStyle={{ fontWeight: 600 }}
                  />
                  <Bar dataKey="presencial" fill="#ff4d00" radius={[6, 6, 0, 0]} barSize={32} />
                  <Bar dataKey="online" fill="#3a4c4d" radius={[6, 6, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Distribution Chart (Real Data) */}
        <div className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 shadow-sm flex flex-col">
          <h3 className="text-xl font-black tracking-tight text-foreground mb-8">Distribuição Ministerial</h3>
          
          {ministryData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center">
              <p className="text-sm text-muted-foreground font-bold">Nenhum voluntário alocado ainda.</p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="h-[250px] w-full relative shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={ministryData}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {ministryData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e2022', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)' }}
                      itemStyle={{ color: '#fff', fontSize: '13px', fontWeight: 'bold' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-black text-foreground">{totalVolunteers}</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">Voluntários</span>
                </div>
              </div>
              <div className="mt-8 space-y-4 flex-1 overflow-y-auto no-scrollbar pr-2">
                {ministryData.map((item, i) => (
                  <div key={item.name} className="flex items-center justify-between group">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full shrink-0 shadow-sm transition-transform group-hover:scale-125" style={{ backgroundColor: COLORS[i % COLORS.length] }}></div>
                      <span className="text-sm font-bold text-muted-foreground group-hover:text-foreground transition-colors truncate max-w-[140px]">{item.name}</span>
                    </div>
                    <span className="text-sm font-black text-foreground bg-foreground/5 px-2 py-1 rounded-lg">
                      {Math.round((item.value / totalVolunteers) * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card/50 backdrop-blur-xl p-6 rounded-[2rem] border border-border/40 shadow-sm flex flex-col justify-between group hover:border-primary/30 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Total de Membros</p>
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h4 className="text-4xl font-black tracking-tighter text-foreground">{totalMembers}</h4>
            <div className="flex items-center text-xs font-bold text-primary bg-primary/10 px-2 py-1 rounded-lg">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              +{newMembersThisMonth}
            </div>
          </div>
        </div>

        <div className="bg-card/50 backdrop-blur-xl p-6 rounded-[2rem] border border-border/40 shadow-sm flex flex-col justify-between group hover:border-secondary/30 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Novas Decisões (Mês)</p>
            <div className="w-8 h-8 rounded-full bg-secondary/10 flex items-center justify-center text-secondary group-hover:scale-110 transition-transform">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h4 className="text-4xl font-black tracking-tighter text-foreground">{newMembersThisMonth}</h4>
            <div className="flex items-center text-xs font-bold text-secondary bg-secondary/10 px-2 py-1 rounded-lg">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              Ativos
            </div>
          </div>
        </div>

        <div className="bg-card/50 backdrop-blur-xl p-6 rounded-[2rem] border border-border/40 shadow-sm flex flex-col justify-between group hover:border-emerald-500/30 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Engajamento Ministerial</p>
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h4 className="text-4xl font-black tracking-tighter text-foreground">{engagementRate}%</h4>
            <div className={cn("flex items-center text-xs font-bold px-2 py-1 rounded-lg", engagementRate > 50 ? "text-emerald-500 bg-emerald-500/10" : "text-amber-500 bg-amber-500/10")}>
              {engagementRate > 50 ? <ArrowUpRight className="w-3 h-3 mr-1" /> : <ArrowDownRight className="w-3 h-3 mr-1" />}
              Servindo
            </div>
          </div>
        </div>

        <div className="bg-card/50 backdrop-blur-xl p-6 rounded-[2rem] border border-border/40 shadow-sm flex flex-col justify-between group hover:border-cyan-500/30 transition-colors">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Meta Batismo (Mock)</p>
            <div className="w-8 h-8 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-500 group-hover:scale-110 transition-transform">
              <CalendarIcon className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-end justify-between">
            <h4 className="text-4xl font-black tracking-tighter text-foreground">85%</h4>
            <div className="flex items-center text-xs font-bold text-cyan-500 bg-cyan-500/10 px-2 py-1 rounded-lg">
              <ArrowUpRight className="w-3 h-3 mr-1" />
              +4.2%
            </div>
          </div>
        </div>
      </div>

      {/* Modal Registrar Culto */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setIsModalOpen(false)}></div>
          <div className="bg-card/90 backdrop-blur-xl w-full max-w-md rounded-[2.5rem] shadow-2xl border border-border/40 relative z-10 overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-border/10 flex justify-between items-center bg-muted/30">
              <h2 className="text-2xl font-black tracking-tight text-foreground">Registrar Culto</h2>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="w-10 h-10 rounded-full bg-foreground/5 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-foreground/10 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateReport} className="p-8 space-y-6">
              <div className="space-y-3">
                <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground ml-1">Nome do Culto</label>
                <input 
                  type="text" 
                  value={reportName}
                  onChange={e => setReportName(e.target.value)}
                  className="w-full bg-muted/50 border border-border/20 rounded-2xl px-5 py-4 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                  placeholder="Ex: Culto de Domingo, Culto de Jovens"
                  required
                />
              </div>

              <div className="space-y-3">
                <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground ml-1">Data</label>
                <input 
                  type="date" 
                  value={reportDate}
                  onChange={e => setReportDate(e.target.value)}
                  className="w-full bg-muted/50 border border-border/20 rounded-2xl px-5 py-4 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground ml-1">Presencial</label>
                  <input 
                    type="number" 
                    min="0"
                    value={attendanceInPerson}
                    onChange={e => setAttendanceInPerson(e.target.value)}
                    className="w-full bg-muted/50 border border-border/20 rounded-2xl px-5 py-4 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                    placeholder="0"
                    required
                  />
                </div>
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-muted-foreground ml-1">Online</label>
                  <input 
                    type="number" 
                    min="0"
                    value={attendanceOnline}
                    onChange={e => setAttendanceOnline(e.target.value)}
                    className="w-full bg-muted/50 border border-border/20 rounded-2xl px-5 py-4 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                    placeholder="0"
                    required
                  />
                </div>
              </div>

              <div className="pt-6 flex justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-4 rounded-2xl text-sm font-bold text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-primary text-white px-8 py-4 rounded-2xl text-sm font-bold hover:brightness-110 transition-all active:scale-95 disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-primary/20"
                >
                  {isSubmitting && <Loader2 className="w-5 h-5 animate-spin" />}
                  Salvar Registro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
