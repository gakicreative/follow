import React, { useState } from 'react';
import { signInWithGoogle } from '../lib/firebase';
import { Chrome, Loader2 } from 'lucide-react';

export default function LoginView() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      setError(err.message || 'Falha ao fazer login com o Google.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-secondary blur-[120px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md bg-card/80 backdrop-blur-xl p-10 rounded-[2.5rem] border border-border/40 shadow-2xl flex flex-col items-center text-center relative z-10">
        <div className="w-20 h-20 bg-primary/10 text-primary rounded-3xl flex items-center justify-center mb-8 shadow-inner border border-primary/20">
          <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
        </div>
        
        <h1 className="text-4xl font-black tracking-tight text-foreground mb-3">
          Follow <span className="text-primary">CG</span>
        </h1>
        <p className="text-muted-foreground font-medium mb-10 leading-relaxed">
          Faça login para acessar a plataforma de gestão e engajamento da nossa igreja.
        </p>

        {error && (
          <div className="w-full bg-red-500/10 border border-red-500/20 text-red-500 text-sm font-bold p-4 rounded-2xl mb-8">
            {error}
          </div>
        )}

        <button
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-3 bg-foreground text-background hover:bg-foreground/90 transition-all active:scale-95 py-4 px-6 rounded-2xl font-bold disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-foreground/10"
        >
          {isLoading ? (
            <Loader2 className="w-6 h-6 animate-spin" />
          ) : (
            <>
              <Chrome className="w-6 h-6" />
              Continuar com o Google
            </>
          )}
        </button>
        
        <p className="mt-10 text-[11px] font-medium text-muted-foreground max-w-xs leading-relaxed">
          Ao continuar, você concorda com os nossos Termos de Serviço e Política de Privacidade.
        </p>
      </div>
    </div>
  );
}
