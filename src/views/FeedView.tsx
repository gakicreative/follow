import React, { useState, useEffect } from 'react';
import { Heart, MessageCircle, Share2, MoreHorizontal, Image as ImageIcon, Video, Calendar as CalendarIcon, Send, Trash2, Loader2 } from 'lucide-react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, increment } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorPhoto: string;
  content: string;
  imageUrl?: string;
  likesCount: number;
  createdAt: any;
}

export default function FeedView() {
  const { user, profile } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
        setPosts(data);
        setLoading(false);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'posts')
    );

    return () => unsubscribe();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !newPostContent.trim()) return;

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorName: profile.displayName || user.displayName || 'Usuário',
        authorPhoto: profile.photoURL || user.photoURL || '',
        content: newPostContent.trim(),
        likesCount: 0,
        createdAt: serverTimestamp()
      });
      setNewPostContent('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'posts');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (postId: string) => {
    try {
      await updateDoc(doc(db, 'posts', postId), {
        likesCount: increment(1)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${postId}`);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!window.confirm('Tem certeza que deseja excluir esta postagem?')) return;
    try {
      await deleteDoc(doc(db, 'posts', postId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}`);
    }
  };

  const formatTime = (timestamp: any) => {
    if (!timestamp) return 'agora mesmo';
    try {
      return formatDistanceToNow(timestamp.toDate(), { addSuffix: true, locale: ptBR });
    } catch (e) {
      return 'recentemente';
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
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex items-baseline justify-between mb-8">
        <h1 className="text-3xl lg:text-4xl font-black tracking-tight text-foreground">Feed de <span className="text-primary">Notícias</span></h1>
        <div className="flex gap-2 bg-secondary p-1.5 rounded-2xl border border-border/40">
          <button className="px-5 py-2 rounded-xl bg-card text-xs font-bold text-primary shadow-sm transition-all">Todos</button>
          <button className="px-5 py-2 rounded-xl bg-transparent text-xs font-bold text-muted-foreground hover:text-foreground transition-colors">Eventos</button>
        </div>
      </header>

      {/* Post Creator */}
      <form onSubmit={handleCreatePost} className="bg-card rounded-3xl p-6 border border-border/40 flex gap-5 shadow-sm mb-8">
        <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border-2 border-white shadow-sm bg-secondary">
          <img src={profile?.photoURL || user?.photoURL || "https://picsum.photos/seed/user/100/100"} alt="Me" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
        <div className="flex-1">
          <textarea 
            value={newPostContent}
            onChange={(e) => setNewPostContent(e.target.value)}
            className="w-full bg-transparent border-none resize-none focus:ring-0 text-foreground placeholder:text-muted-foreground text-lg py-1 min-h-[80px] font-medium" 
            placeholder="O que está acontecendo na comunidade?"
            required
          ></textarea>
          <div className="flex justify-between items-center pt-4 mt-2 border-t border-border/40">
            <div className="flex gap-2">
              <button type="button" className="flex items-center gap-2 text-muted-foreground hover:text-primary hover:bg-primary/10 px-3 py-2 rounded-xl transition-all">
                <ImageIcon className="w-5 h-5" />
                <span className="text-xs font-bold hidden sm:inline">Foto</span>
              </button>
              <button type="button" className="flex items-center gap-2 text-muted-foreground hover:text-primary hover:bg-primary/10 px-3 py-2 rounded-xl transition-all">
                <Video className="w-5 h-5" />
                <span className="text-xs font-bold hidden sm:inline">Vídeo</span>
              </button>
              <button type="button" className="flex items-center gap-2 text-muted-foreground hover:text-primary hover:bg-primary/10 px-3 py-2 rounded-xl transition-all">
                <CalendarIcon className="w-5 h-5" />
                <span className="text-xs font-bold hidden sm:inline">Evento</span>
              </button>
            </div>
            <button 
              type="submit" 
              disabled={isSubmitting || !newPostContent.trim()}
              className="bg-primary text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:brightness-110 active:scale-95 transition-all shadow-[0_8px_20px_rgba(41,69,255,0.25)] disabled:opacity-50 flex items-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Postar'}
            </button>
          </div>
        </div>
      </form>

      {/* Posts List */}
      <div className="space-y-6">
        {posts.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground bg-card rounded-3xl border border-border/40 shadow-sm">
            <div className="bg-secondary/50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
              <MessageCircle className="w-10 h-10 text-muted-foreground/50" />
            </div>
            <p className="font-black text-lg text-foreground mb-2">Nenhuma postagem ainda.</p>
            <p className="text-sm font-medium">Seja o primeiro a compartilhar algo!</p>
          </div>
        ) : (
          posts.map(post => (
            <article key={post.id} className="bg-card rounded-3xl overflow-hidden border border-border/40 shadow-sm hover:shadow-md transition-shadow">
              <div className="p-6 sm:p-8">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white shadow-sm bg-secondary">
                      {post.authorPhoto ? (
                        <img src={post.authorPhoto} alt={post.authorName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground font-bold">
                          {post.authorName.charAt(0)}
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-base font-black text-foreground">{post.authorName}</h3>
                      <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">{formatTime(post.createdAt)}</p>
                    </div>
                  </div>
                  
                  {(profile?.role === 'admin' || user?.uid === post.authorId) && (
                    <button 
                      onClick={() => handleDeletePost(post.id)}
                      className="text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors p-2 rounded-xl"
                      title="Excluir postagem"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <p className="text-foreground leading-relaxed mb-6 whitespace-pre-wrap font-medium text-[15px]">{post.content}</p>
                
                {post.imageUrl && (
                  <div className="rounded-2xl overflow-hidden border border-border/40 mb-6 bg-secondary">
                    <img src={post.imageUrl} alt="Post" className="w-full aspect-video object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}

                <div className="flex items-center justify-between pt-5 border-t border-border/40">
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleLike(post.id)}
                      className="flex items-center gap-2 text-muted-foreground hover:text-primary hover:bg-primary/5 px-3 py-2 rounded-xl transition-all group"
                    >
                      <Heart className="w-5 h-5 group-hover:fill-primary/20 group-hover:text-primary transition-colors" />
                      <span className="text-sm font-bold">{post.likesCount}</span>
                    </button>
                    <button className="flex items-center gap-2 text-muted-foreground hover:text-foreground hover:bg-secondary px-3 py-2 rounded-xl transition-all">
                      <MessageCircle className="w-5 h-5" />
                      <span className="text-sm font-bold">0</span>
                    </button>
                    <button className="flex items-center gap-2 text-muted-foreground hover:text-foreground hover:bg-secondary px-3 py-2 rounded-xl transition-all">
                      <Share2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
