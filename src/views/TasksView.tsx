import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  MoreVertical, 
  Plus,
  Filter,
  Search,
  X,
  Loader2,
  Trash2,
  User,
  ArrowLeft,
  Users,
  ChevronRight
} from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assigneeId: string;
  creatorId: string;
  ministryId: string;
  createdAt: any;
}

interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  email: string;
}

interface Ministry {
  id: string;
  name: string;
  description: string;
  leaderId: string;
  members: string[];
}

const columns = [
  { id: 'todo', label: 'Triagem', color: 'bg-primary' },
  { id: 'in-progress', label: 'Em Acompanhamento', color: 'bg-amber-500' },
  { id: 'done', label: 'Concluído', color: 'bg-green-500' },
] as const;

export default function TasksView() {
  const { profile } = useAuth();
  const isAdminOrLeader = profile?.role === 'admin' || profile?.role === 'leader';

  const [tasks, setTasks] = useState<Task[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [ministries, setMinistries] = useState<Ministry[]>([]);
  const [selectedMinistryId, setSelectedMinistryId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskStatus, setNewTaskStatus] = useState<'todo' | 'in-progress' | 'done'>('todo');

  // Drag State
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  useEffect(() => {
    const unsubMinistries = onSnapshot(
      collection(db, 'ministries'),
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Ministry));
        setMinistries(data);
        
        // Auto-select logic based on role
        if (profile?.role === 'leader') {
          const ledMinistry = data.find(m => m.leaderId === profile.uid);
          if (ledMinistry) {
            setSelectedMinistryId(ledMinistry.id);
          }
        } else if (profile?.role === 'member') {
          const memberMinistries = data.filter(m => m.members?.includes(profile.uid));
          if (memberMinistries.length === 1) {
            setSelectedMinistryId(memberMinistries[0].id);
          }
        }
        
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'ministries')
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const data = snapshot.docs.map(doc => doc.data() as UserProfile);
        setUsers(data);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    return () => {
      unsubMinistries();
      unsubUsers();
    };
  }, [profile]);

  useEffect(() => {
    if (!selectedMinistryId) {
      setTasks([]);
      return;
    }

    const unsubTasks = onSnapshot(
      query(
        collection(db, 'tasks'), 
        where('ministryId', '==', selectedMinistryId)
      ),
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Task));
        // Sort in memory since we can't easily compound query without index
        data.sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate() : new Date(0);
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate() : new Date(0);
          return dateB.getTime() - dateA.getTime();
        });
        setTasks(data);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'tasks')
    );

    return () => unsubTasks();
  }, [selectedMinistryId]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !selectedMinistryId) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'tasks'), {
        title: newTaskTitle.trim(),
        description: newTaskDesc.trim(),
        status: newTaskStatus,
        priority: newTaskPriority,
        assigneeId: newTaskAssignee,
        creatorId: profile?.uid,
        ministryId: selectedMinistryId,
        createdAt: serverTimestamp()
      });
      setIsModalOpen(false);
      setNewTaskTitle('');
      setNewTaskDesc('');
      setNewTaskPriority('medium');
      setNewTaskAssignee('');
      setNewTaskStatus('todo');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta tarefa?')) return;
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, status: 'todo' | 'in-progress' | 'done') => {
    e.preventDefault();
    if (!draggedTaskId) return;

    const task = tasks.find(t => t.id === draggedTaskId);
    if (task && task.status !== status) {
      try {
        await updateDoc(doc(db, 'tasks', draggedTaskId), { status });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `tasks/${draggedTaskId}`);
      }
    }
    setDraggedTaskId(null);
  };

  const getUser = (uid: string) => users.find(u => u.uid === uid);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  // If no ministry is selected, show the selection view
  if (!selectedMinistryId) {
    const availableMinistries = profile?.role === 'admin' 
      ? ministries 
      : ministries.filter(m => m.members?.includes(profile?.uid || '') || m.leaderId === profile?.uid);

    return (
      <div className="h-full flex flex-col space-y-8 animate-in fade-in slide-in-from-right-4 duration-500 pb-8">
        <header>
          <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Fluxo de <span className="text-primary">Tarefas</span></h1>
          <p className="text-muted-foreground mt-1 font-medium">Selecione um ministério para visualizar o quadro de tarefas.</p>
        </header>

        {availableMinistries.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-10 bg-card/50 backdrop-blur-xl rounded-[2.5rem] border border-border/40 shadow-sm">
            <div className="w-24 h-24 bg-muted/50 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <Users className="w-10 h-10 text-muted-foreground opacity-50" />
            </div>
            <h3 className="text-2xl font-black tracking-tight text-foreground mb-3">Nenhum Ministério</h3>
            <p className="text-muted-foreground font-medium max-w-md leading-relaxed">
              Você ainda não faz parte de nenhum ministério. As tarefas são organizadas por ministério.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {availableMinistries.map(ministry => (
              <div 
                key={ministry.id}
                onClick={() => setSelectedMinistryId(ministry.id)}
                className="bg-card/50 backdrop-blur-xl p-8 rounded-[2rem] border border-border/40 hover:border-primary/40 cursor-pointer transition-all hover:shadow-lg hover:shadow-primary/5 group relative overflow-hidden"
              >
                <div className="absolute -right-6 -top-6 w-32 h-32 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors pointer-events-none"></div>
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-sm border border-primary/20">
                  <CheckCircle2 className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-2xl font-black tracking-tight text-foreground mb-3">{ministry.name}</h3>
                <p className="text-sm font-medium text-muted-foreground line-clamp-2 leading-relaxed">{ministry.description}</p>
                <div className="mt-8 flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span className="bg-foreground/5 px-3 py-1.5 rounded-lg">{ministry.members?.length || 0} membros</span>
                  <span className="text-primary group-hover:translate-x-1 transition-transform flex items-center gap-1">Acessar Quadro <ChevronRight className="w-4 h-4" /></span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const currentMinistry = ministries.find(m => m.id === selectedMinistryId);

  return (
    <div className="h-full flex flex-col space-y-8 animate-in fade-in slide-in-from-right-4 duration-500 pb-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-3">
            {(profile?.role === 'admin' || (profile?.role === 'member' && ministries.filter(m => m.members?.includes(profile.uid)).length > 1)) && (
              <button 
                onClick={() => setSelectedMinistryId(null)}
                className="w-8 h-8 flex items-center justify-center bg-muted/50 rounded-xl hover:bg-primary hover:text-white transition-colors text-muted-foreground shadow-sm"
                title="Voltar para Ministérios"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <span className="px-3 py-1.5 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-lg border border-primary/20 shadow-sm">
              {currentMinistry?.name}
            </span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Fluxo de <span className="text-primary">Tarefas</span></h1>
          <p className="text-muted-foreground mt-1 font-medium">Gerencie o aconselhamento e as demandas da comunidade.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group hidden sm:block">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar tarefas..." 
              className="bg-muted/50 border border-border/20 rounded-2xl pl-11 pr-4 py-3 text-sm font-medium w-56 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all shadow-sm"
            />
          </div>
          <button className="w-11 h-11 flex items-center justify-center bg-muted/50 rounded-2xl border border-border/20 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shadow-sm">
            <Filter className="w-5 h-5" />
          </button>
          <button 
            onClick={() => {
              setNewTaskStatus('todo');
              setIsModalOpen(true);
            }}
            className="bg-primary text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2 shadow-lg shadow-primary/20 hover:brightness-110 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Tarefa</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex gap-6 overflow-x-auto pb-4 no-scrollbar">
        {columns.map(col => (
          <div 
            key={col.id} 
            className="flex-shrink-0 w-80 flex flex-col gap-4"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, col.id)}
          >
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full", col.color)}></div>
                <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground">{col.label}</h3>
              </div>
              <span className="text-[10px] font-black text-muted-foreground/50 bg-muted px-2 py-0.5 rounded-full">
                {tasks.filter(t => t.status === col.id).length}
              </span>
            </div>

            <div className="flex-1 space-y-4 min-h-[200px] rounded-2xl transition-colors">
              {tasks.filter(t => t.status === col.id).map(task => {
                const assignee = getUser(task.assigneeId);
                return (
                  <div 
                    key={task.id} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, task.id)}
                    className={cn(
                      "bg-card p-4 rounded-2xl border border-border/10 shadow-sm group hover:border-primary/30 transition-all cursor-grab active:cursor-grabbing relative",
                      col.id === 'done' && "opacity-60",
                      draggedTaskId === task.id && "opacity-50 scale-95"
                    )}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <span className={cn(
                        "text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-wider",
                        task.priority === 'high' ? "bg-red-500/10 text-red-500" : 
                        task.priority === 'medium' ? "bg-amber-500/10 text-amber-500" : 
                        "bg-muted text-muted-foreground"
                      )}>
                        {task.priority === 'high' ? 'Urgente' : task.priority === 'medium' ? 'Média' : 'Baixa'}
                      </span>
                      
                      {(profile?.role === 'admin' || profile?.uid === task.creatorId) && (
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <h4 className="text-sm font-bold mb-2">{task.title}</h4>
                    {task.description && (
                      <p className="text-xs text-muted-foreground mb-4 line-clamp-2">{task.description}</p>
                    )}
                    
                    <div className="flex justify-between items-center mt-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full overflow-hidden border border-border/20 bg-muted flex items-center justify-center">
                          {assignee?.photoURL ? (
                            <img src={assignee.photoURL} alt={assignee.displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          ) : (
                            <User className="w-3 h-3 text-muted-foreground" />
                          )}
                        </div>
                        <span className="text-[10px] font-bold text-muted-foreground truncate max-w-[100px]">
                          {assignee?.displayName || 'Não atribuído'}
                        </span>
                      </div>
                      {col.id === 'done' ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                      ) : (
                        <Clock className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                );
              })}
              
              <button 
                onClick={() => {
                  setNewTaskStatus(col.id);
                  setIsModalOpen(true);
                }}
                className="w-full py-3 border-2 border-dashed border-border/10 rounded-2xl text-muted-foreground hover:text-primary hover:border-primary/30 transition-all flex items-center justify-center gap-2 group"
              >
                <Plus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-bold uppercase tracking-widest">Adicionar</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Create Task Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card w-full max-w-md rounded-3xl border border-border/10 shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-border/10 flex items-center justify-between">
              <h2 className="text-xl font-bold">Nova Tarefa</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Título da Tarefa</label>
                <input 
                  type="text" 
                  required
                  value={newTaskTitle}
                  onChange={e => setNewTaskTitle(e.target.value)}
                  className="w-full bg-muted border border-border/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 transition-colors"
                  placeholder="Ex: Organizar sala das crianças"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Status</label>
                  <select 
                    value={newTaskStatus}
                    onChange={e => setNewTaskStatus(e.target.value as any)}
                    className="w-full bg-muted border border-border/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 transition-colors appearance-none"
                  >
                    <option value="todo">Triagem</option>
                    <option value="in-progress">Em Acompanhamento</option>
                    <option value="done">Concluído</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Prioridade</label>
                  <select 
                    value={newTaskPriority}
                    onChange={e => setNewTaskPriority(e.target.value as any)}
                    className="w-full bg-muted border border-border/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 transition-colors appearance-none"
                  >
                    <option value="low">Baixa</option>
                    <option value="medium">Média</option>
                    <option value="high">Urgente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Responsável (Opcional)</label>
                <select 
                  value={newTaskAssignee}
                  onChange={e => setNewTaskAssignee(e.target.value)}
                  className="w-full bg-muted border border-border/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 transition-colors appearance-none"
                >
                  <option value="">Não atribuído</option>
                  {users.map(u => (
                    <option key={u.uid} value={u.uid}>{u.displayName || u.email}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Descrição (Opcional)</label>
                <textarea 
                  value={newTaskDesc}
                  onChange={e => setNewTaskDesc(e.target.value)}
                  className="w-full bg-muted border border-border/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-primary/50 transition-colors resize-none h-20"
                  placeholder="Detalhes adicionais sobre a tarefa..."
                />
              </div>

              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-sm bg-muted text-foreground hover:bg-muted/80 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-sm bg-primary text-white hover:brightness-110 transition-colors disabled:opacity-50 flex items-center justify-center"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Criar Tarefa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
