import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  CheckSquare, 
  TrendingUp, 
  Rss, 
  Settings, 
  LogOut, 
  Plus,
  Search,
  Bell,
  HelpCircle,
  Menu,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { View } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { logOut } from '../lib/firebase';

interface LayoutProps {
  children: React.ReactNode;
  currentView: View;
  onViewChange: (view: View) => void;
}

export default function Layout({ children, currentView, onViewChange }: LayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const { user, profile } = useAuth();

  const handleLogout = async () => {
    try {
      await logOut();
    } catch (error) {
      console.error("Failed to log out", error);
    }
  };

  const allNavItems = [
    { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
    { id: 'teams', label: 'Ministérios', icon: Users },
    { id: 'calendar', label: 'Agenda', icon: Calendar },
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
    { id: 'performance', label: 'Desempenho', icon: TrendingUp },
    { id: 'feed', label: 'Feed de Notícias', icon: Rss },
  ];

  const navItems = allNavItems.filter(item => {
    if (profile?.role === 'admin' || profile?.role === 'leader') {
      return true; // Admin and Leader see everything
    }
    // Members only see Início, Agenda, Tarefas, Feed
    return ['dashboard', 'calendar', 'tasks', 'feed'].includes(item.id);
  });

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-border/40 bg-card sticky top-0 h-screen p-4 shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-10">
        <div className="mb-10 px-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-[0_4px_12px_rgba(41,69,255,0.3)]">
              <span className="text-white font-black text-xl">F</span>
            </div>
            <span className="text-2xl font-black text-foreground tracking-tighter">.CG</span>
          </div>
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold mt-1">Follow Admin</p>
        </div>

        <nav className="flex-1 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => onViewChange(item.id as View)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-200 group",
                currentView === item.id 
                  ? "bg-primary text-white font-bold shadow-[0_8px_20px_rgba(41,69,255,0.25)]" 
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              )}
            >
              <item.icon className={cn("w-5 h-5", currentView === item.id ? "text-white" : "text-muted-foreground group-hover:text-primary")} />
              <span className="text-sm tracking-tight">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="pt-4 mt-4 space-y-2 border-t border-border/40">
          <button className="w-full bg-secondary text-primary hover:bg-primary hover:text-white font-bold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 mb-6 transition-all active:scale-95">
            <Plus className="w-4 h-4" />
            <span className="text-sm">Novo Registro</span>
          </button>
          
          <button 
            onClick={() => onViewChange('profile')}
            className="w-full flex items-center gap-3 px-4 py-3 text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors rounded-2xl group"
          >
            <Settings className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
            <span className="text-sm font-semibold">Configurações</span>
          </button>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-2xl group"
          >
            <LogOut className="w-5 h-5 text-muted-foreground group-hover:text-destructive" />
            <span className="text-sm font-semibold">Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 bg-background">
        {/* Topbar */}
        <header className="h-20 border-b border-border/40 bg-background/95 backdrop-blur sticky top-0 z-40 px-4 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-4 flex-1">
            <button 
              className="lg:hidden p-2 text-muted-foreground hover:text-foreground"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="hidden md:flex items-center bg-white px-4 py-3 rounded-2xl gap-3 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-border/20 focus-within:border-primary/30 transition-all max-w-md w-full">
              <Search className="w-5 h-5 text-muted-foreground" />
              <input 
                type="text" 
                placeholder="Search..." 
                className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-muted-foreground font-medium outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-6">
            <button className="relative p-3 bg-white rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-border/20 text-muted-foreground hover:text-primary transition-all hover:-translate-y-0.5">
              <Bell className="w-5 h-5" />
              <span className="absolute top-3 right-3 w-2 h-2 bg-destructive rounded-full border-2 border-white"></span>
            </button>
            <div className="h-8 w-px bg-border/40 hidden sm:block"></div>
            <button 
              onClick={() => onViewChange('profile')}
              className="flex items-center gap-4 hover:bg-white p-2 pr-4 rounded-full transition-all text-left shadow-[0_4px_20px_rgba(0,0,0,0.02)] border border-transparent hover:border-border/20"
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm">
                <img 
                  src={profile?.photoURL || user?.photoURL || "https://picsum.photos/seed/user/100/100"} 
                  alt="Avatar" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-bold leading-none text-foreground">{profile?.displayName || user?.displayName || 'Usuário'}</p>
                <p className="text-[11px] font-semibold text-muted-foreground mt-1 capitalize">{profile?.role || 'Membro'}</p>
              </div>
            </button>
          </div>
        </header>

        {/* View Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/20 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-card p-4 flex flex-col shadow-2xl animate-in slide-in-from-left duration-300 rounded-r-3xl">
            <div className="flex items-center justify-between mb-8 px-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center shadow-[0_4px_12px_rgba(41,69,255,0.3)]">
                  <span className="text-white font-black text-xl">F</span>
                </div>
                <span className="text-2xl font-black text-foreground tracking-tighter">.CG</span>
              </div>
              <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-muted-foreground hover:bg-secondary rounded-full transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <button 
              onClick={() => {
                onViewChange('profile');
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center gap-4 px-4 py-3 mb-6 bg-secondary/30 hover:bg-secondary/60 rounded-2xl transition-colors text-left w-full"
            >
              <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm">
                <img 
                  src={profile?.photoURL || user?.photoURL || "https://picsum.photos/seed/user/100/100"} 
                  alt="Avatar" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div>
                <p className="text-sm font-bold leading-none text-foreground">{profile?.displayName || user?.displayName || 'Usuário'}</p>
                <p className="text-[11px] font-semibold text-muted-foreground mt-1 capitalize">{profile?.role || 'Membro'}</p>
              </div>
            </button>

            <nav className="flex-1 space-y-2">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    onViewChange(item.id as View);
                    setIsMobileMenuOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all duration-200",
                    currentView === item.id 
                      ? "bg-primary text-white font-bold shadow-[0_8px_20px_rgba(41,69,255,0.25)]" 
                      : "text-muted-foreground hover:bg-secondary/50 hover:text-foreground"
                  )}
                >
                  <item.icon className={cn("w-5 h-5", currentView === item.id ? "text-white" : "text-muted-foreground")} />
                  <span className="text-sm">{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="pt-4 mt-4 border-t border-border/40">
              <button 
                onClick={() => {
                  handleLogout();
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors rounded-2xl"
              >
                <LogOut className="w-5 h-5 text-muted-foreground" />
                <span className="text-sm font-semibold">Sair</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
