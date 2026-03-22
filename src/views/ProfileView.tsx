import React, { useState, useEffect } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Camera, 
  Save,
  Loader2,
  ShieldAlert
} from 'lucide-react';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';

export default function ProfileView() {
  const { user, profile } = useAuth();
  
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthdate, setBirthdate] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhone(profile.phone || '');
      setBirthdate(profile.birthdate || '');
      setPhotoURL(profile.photoURL || '');
    }
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile) return;

    setIsSubmitting(true);
    setSuccessMessage('');

    try {
      const updates: any = {};
      if (displayName !== profile.displayName) updates.displayName = displayName;
      if (phone !== profile.phone) updates.phone = phone;
      if (birthdate !== profile.birthdate) updates.birthdate = birthdate;
      if (photoURL !== profile.photoURL) updates.photoURL = photoURL;

      if (Object.keys(updates).length > 0) {
        await updateDoc(doc(db, 'users', user.uid), updates);
        setSuccessMessage('Perfil atualizado com sucesso!');
        setTimeout(() => setSuccessMessage(''), 3000);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-3xl mx-auto pb-8">
      <header className="mb-8">
        <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Meu <span className="text-primary">Perfil</span></h1>
        <p className="text-muted-foreground mt-2 font-medium">Gerencie suas informações pessoais e preferências.</p>
      </header>

      <div className="bg-card border border-border/40 rounded-3xl overflow-hidden shadow-sm">
        <div className="h-40 bg-gradient-to-r from-primary/20 to-secondary/20 relative">
          <div className="absolute -bottom-16 left-8">
            <div className="relative group cursor-pointer">
              <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-card bg-secondary flex items-center justify-center shadow-lg">
                {photoURL ? (
                  <img src={photoURL} alt={displayName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                ) : (
                  <User className="w-12 h-12 text-muted-foreground" />
                )}
              </div>
              <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="w-8 h-8 text-white" />
              </div>
            </div>
          </div>
          
          <div className="absolute top-6 right-6">
            <span className={cn(
              "px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-xl border-2 flex items-center gap-1.5 shadow-sm",
              profile.role === 'admin' ? "bg-red-500/10 text-red-500 border-red-500/20" :
              profile.role === 'leader' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
              "bg-primary/10 text-primary border-primary/20"
            )}>
              {profile.role === 'admin' && <ShieldAlert className="w-3 h-3" />}
              {profile.role === 'admin' ? 'Administrador' : profile.role === 'leader' ? 'Líder' : 'Membro'}
            </span>
          </div>
        </div>

        <div className="pt-24 p-8 sm:p-10">
          <form onSubmit={handleSaveProfile} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4" /> Nome Completo
                </label>
                <input 
                  type="text" 
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-5 py-3.5 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="Seu nome"
                />
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Mail className="w-4 h-4" /> Email (Fixo)
                </label>
                <input 
                  type="email" 
                  value={profile.email}
                  disabled
                  className="w-full bg-secondary/50 border border-border/20 rounded-2xl px-5 py-3.5 text-sm font-medium text-muted-foreground cursor-not-allowed"
                />
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Phone className="w-4 h-4" /> Telefone
                </label>
                <input 
                  type="tel" 
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-5 py-3.5 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="(00) 00000-0000"
                />
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-4 h-4" /> Data de Nascimento
                </label>
                <input 
                  type="date" 
                  value={birthdate}
                  onChange={e => setBirthdate(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-5 py-3.5 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>

              <div className="space-y-3 md:col-span-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Camera className="w-4 h-4" /> URL da Foto de Perfil
                </label>
                <input 
                  type="url" 
                  value={photoURL}
                  onChange={e => setPhotoURL(e.target.value)}
                  className="w-full bg-secondary border border-border/40 rounded-2xl px-5 py-3.5 text-sm font-medium focus:outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
                  placeholder="https://exemplo.com/minha-foto.jpg"
                />
                <p className="text-[11px] font-medium text-muted-foreground">Cole o link de uma imagem para atualizar sua foto de perfil.</p>
              </div>
            </div>

            <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border/40">
              <div className="text-sm font-bold text-green-500 h-5">
                {successMessage}
              </div>
              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-primary text-white px-8 py-3.5 rounded-2xl font-bold flex items-center justify-center gap-2 hover:brightness-110 active:scale-95 transition-all shadow-[0_8px_20px_rgba(41,69,255,0.25)] disabled:opacity-50"
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Salvar Alterações
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
