import React, { useState, useEffect } from 'react';
import { Users, Music, Heart, Baby, MoreVertical, Edit2, Rocket, Plus, Shield, ShieldAlert, ShieldCheck, X, Loader2 } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

const iconMap: Record<string, any> = {
  music: Music,
  heart: Heart,
  baby: Baby,
  users: Users,
};

interface Ministry {
  id: string;
  name: string;
  description: string;
  leaderId: string;
  createdAt: any;
}

interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: 'admin' | 'leader' | 'member';
  createdAt: any;
}

export default function TeamsView() {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';
  
  const [activeTab, setActiveTab] = useState<'teams' | 'members'>('teams');
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  
  // Form state
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [newTeamLeader, setNewTeamLeader] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsubMinistries = onSnapshot(
      collection(db, 'ministries'),
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ministry));
        setMinistries(data);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'ministries')
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const data = snapshot.docs.map(doc => doc.data() as UserProfile);
        setUsers(data);
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    return () => {
      unsubMinistries();
      unsubUsers();
    };
  }, []);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'ministries'), {
        name: newTeamName,
        description: newTeamDesc,
        leaderId: newTeamLeader,
        createdAt: serverTimestamp()
      });
      setIsTeamModalOpen(false);
      setNewTeamName('');
      setNewTeamDesc('');
      setNewTeamLeader('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'ministries');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateRole = async (role: 'admin' | 'leader' | 'member') => {
    if (!isAdmin || !selectedUser) return;
    
    setIsSubmitting(true);
    try {
      await updateDoc(doc(db, 'users', selectedUser.uid), {
        role
      });
      setIsRoleModalOpen(false);
      setSelectedUser(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${selectedUser.uid}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getUser = (uid: string) => users.find(u => u.uid === uid);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Gestão de <span className="text-primary">Equipes</span></h1>
          <p className="text-muted-foreground mt-1">Coordene ministérios, acompanhe líderes e gerencie membros.</p>
        </div>
        
        <div className="flex items-center gap-4 bg-muted/50 p-1 rounded-xl border border-border/10">
          <button 
            onClick={() => setActiveTab('teams')}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-bold transition-all",
              activeTab === 'teams' ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Ministérios
          </button>
          <button 
            onClick={() => setActiveTab('members')}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-bold transition-all",
              activeTab === 'members' ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Membros
          </button>
        </div>
      </header>

      {activeTab === 'teams' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {ministries.map(team => {
            const leader = getUser(team.leaderId);
            return (
              <div key={team.id} className="bg-card border border-border/40 rounded-3xl overflow-hidden flex flex-col group transition-all duration-300 hover:border-primary/30 shadow-soft hover:shadow-card">
                <div className="h-24 bg-secondary/50 p-6 flex justify-between items-start">
                  <span className="px-3 py-1 bg-green-500/10 text-green-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-green-500/20 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
                    Ativa
                  </span>
                  {isAdmin && (
                    <button className="text-muted-foreground hover:text-primary transition-colors">
                      <Edit2 className="w-5 h-5" />
                    </button>
                  )}
                </div>
                <div className="px-6 pb-6 -mt-8 flex-grow">
                  <div className="bg-card w-16 h-16 rounded-2xl flex items-center justify-center border border-border/40 mb-4 shadow-sm">
                    <Users className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-xl font-black text-foreground mb-1">{team.name}</h3>
                  <p className="text-muted-foreground text-sm mb-6 line-clamp-2 font-medium">{team.description || 'Sem descrição.'}</p>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-2xl border border-border/40">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm bg-secondary flex items-center justify-center">
                          {leader?.photoURL ? (
                            <img src={leader.photoURL} alt={leader.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Users className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">Líder</span>
                          <span className="text-sm font-bold truncate max-w-[120px]">{leader?.displayName || 'Sem líder'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Create New Team Card */}
          {isAdmin && (
            <div 
              onClick={() => setIsTeamModalOpen(true)}
              className="bg-transparent border-2 border-dashed border-border/40 rounded-3xl flex flex-col items-center justify-center p-8 group hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer min-h-[350px]"
            >
              <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4 group-hover:bg-primary group-hover:text-white transition-colors shadow-sm">
                <Plus className="w-8 h-8 text-muted-foreground group-hover:text-white transition-colors" />
              </div>
              <h3 className="text-lg font-black text-muted-foreground group-hover:text-primary transition-colors">Criar Nova Equipe</h3>
              <p className="text-muted-foreground text-sm font-medium text-center mt-2 max-w-[200px]">Adicione um novo ministério ou grupo de trabalho.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="bg-card border border-border/40 rounded-3xl overflow-hidden shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border/40 bg-secondary/30">
                  <th className="p-5 text-xs font-bold text-muted-foreground uppercase tracking-wider">Membro</th>
                  <th className="p-5 text-xs font-bold text-muted-foreground uppercase tracking-wider">Email</th>
                  <th className="p-5 text-xs font-bold text-muted-foreground uppercase tracking-wider">Função</th>
                  <th className="p-5 text-xs font-bold text-muted-foreground uppercase tracking-wider text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {users.map(u => (
                  <tr key={u.uid} className="hover:bg-secondary/30 transition-colors">
                    <td className="p-5">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-sm bg-secondary flex items-center justify-center">
                          {u.photoURL ? (
                            <img src={u.photoURL} alt={u.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <Users className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                        <span className="font-bold text-sm">{u.displayName || 'Sem nome'}</span>
                      </div>
                    </td>
                    <td className="p-5 text-sm text-muted-foreground font-medium">{u.email}</td>
                    <td className="p-5">
                      <span className={cn(
                        "px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded-full border flex items-center gap-1.5 w-max",
                        u.role === 'admin' ? "bg-red-500/10 text-red-500 border-red-500/20" :
                        u.role === 'leader' ? "bg-primary/10 text-primary border-primary/20" :
                        "bg-secondary text-muted-foreground border-border/40"
                      )}>
                        {u.role === 'admin' && <ShieldAlert className="w-3.5 h-3.5" />}
                        {u.role === 'leader' && <ShieldCheck className="w-3.5 h-3.5" />}
                        {u.role === 'member' && <Users className="w-3.5 h-3.5" />}
                        {u.role}
                      </span>
                    </td>
                    <td className="p-5 text-right">
                      {isAdmin && u.uid !== profile?.uid && (
                        <button 
                          onClick={() => {
                            setSelectedUser(u);
                            setIsRoleModalOpen(true);
                          }}
                          className="text-xs font-bold text-primary hover:text-primary/80 transition-colors uppercase tracking-wider bg-primary/10 hover:bg-primary/20 px-3 py-1.5 rounded-lg"
                        >
                          Alterar Função
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Team Modal */}
      {isTeamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border/40 shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-border/40 flex items-center justify-between">
              <h2 className="text-xl font-black">Nova Equipe</h2>
              <button onClick={() => setIsTeamModalOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors bg-secondary p-2 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTeam} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Nome do Ministério</label>
                <input 
                  type="text" 
                  required
                  value={newTeamName}
                  onChange={e => setNewTeamName(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="Ex: Louvor, Kids, Mídia..."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Descrição</label>
                <textarea 
                  value={newTeamDesc}
                  onChange={e => setNewTeamDesc(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all resize-none h-24"
                  placeholder="Descreva o propósito desta equipe..."
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Líder Responsável</label>
                <select 
                  required
                  value={newTeamLeader}
                  onChange={e => setNewTeamLeader(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-4 py-3 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all appearance-none cursor-pointer"
                >
                  <option value="" disabled>Selecione um líder...</option>
                  {users.map(u => (
                    <option key={u.uid} value={u.uid}>{u.displayName || u.email}</option>
                  ))}
                </select>
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsTeamModalOpen(false)}
                  className="flex-1 py-3 px-4 rounded-2xl font-bold text-sm bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-2xl font-bold text-sm bg-primary text-white hover:brightness-110 transition-colors disabled:opacity-50 flex items-center justify-center shadow-[0_8px_20px_rgba(41,69,255,0.25)]"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Criar Equipe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Role Modal */}
      {isRoleModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-sm rounded-3xl border border-border/40 shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-border/40 flex items-center justify-between">
              <h2 className="text-xl font-black">Alterar Função</h2>
              <button onClick={() => setIsRoleModalOpen(false)} className="text-muted-foreground hover:text-foreground transition-colors bg-secondary p-2 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-sm bg-secondary flex items-center justify-center">
                  {selectedUser.photoURL ? (
                    <img src={selectedUser.photoURL} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <Users className="w-6 h-6 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <p className="font-black text-lg leading-tight">{selectedUser.displayName}</p>
                  <p className="text-xs font-medium text-muted-foreground mt-0.5">{selectedUser.email}</p>
                </div>
              </div>

              <div className="space-y-3">
                <button 
                  onClick={() => handleUpdateRole('member')}
                  disabled={isSubmitting}
                  className={cn(
                    "w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all",
                    selectedUser.role === 'member' ? "bg-secondary border-primary/50 shadow-sm" : "border-border/40 hover:bg-secondary/50"
                  )}
                >
                  <div className={cn("p-2 rounded-xl", selectedUser.role === 'member' ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground")}>
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Membro</p>
                    <p className="text-xs font-medium text-muted-foreground mt-0.5">Acesso padrão ao app.</p>
                  </div>
                </button>

                <button 
                  onClick={() => handleUpdateRole('leader')}
                  disabled={isSubmitting}
                  className={cn(
                    "w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all",
                    selectedUser.role === 'leader' ? "bg-primary/5 border-primary/50 shadow-sm" : "border-border/40 hover:bg-secondary/50"
                  )}
                >
                  <div className={cn("p-2 rounded-xl", selectedUser.role === 'leader' ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground")}>
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Líder</p>
                    <p className="text-xs font-medium text-muted-foreground mt-0.5">Pode gerenciar eventos e tarefas.</p>
                  </div>
                </button>

                <button 
                  onClick={() => handleUpdateRole('admin')}
                  disabled={isSubmitting}
                  className={cn(
                    "w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all",
                    selectedUser.role === 'admin' ? "bg-red-500/5 border-red-500/50 shadow-sm" : "border-border/40 hover:bg-secondary/50"
                  )}
                >
                  <div className={cn("p-2 rounded-xl", selectedUser.role === 'admin' ? "bg-red-500/10 text-red-500" : "bg-secondary text-muted-foreground")}>
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-sm">Administrador</p>
                    <p className="text-xs font-medium text-muted-foreground mt-0.5">Acesso total ao sistema.</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
