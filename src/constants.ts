import { Post, Task, Team } from './types';

export const MOCK_POSTS: Post[] = [
  {
    id: '1',
    author: {
      name: 'Juliana Ribeiro',
      role: 'Coord. Kids',
      avatar: 'https://picsum.photos/seed/juliana/100/100',
    },
    content: 'Novo material para a EBD infantil está disponível na recepção. O tema deste mês: "Heróis da Fé". 🎨✨',
    likes: 14,
    comments: 3,
    timestamp: '2h atrás',
  },
  {
    id: '2',
    author: {
      name: 'Pastor Ricardo Alves',
      role: 'Palavra do Pastor',
      avatar: 'https://picsum.photos/seed/ricardo/100/100',
    },
    content: 'Um pequeno resumo da mensagem de domingo para quem não pôde estar presente. Lembre-se: o deserto é o lugar da preparação.',
    image: 'https://picsum.photos/seed/church/800/450',
    likes: 856,
    comments: 102,
    timestamp: '1 dia atrás',
  },
];

export const MOCK_TASKS: Task[] = [
  { id: '1', title: 'Visita: Família Souza', status: 'todo', priority: 'high', assignee: 'Pr. Anderson' },
  { id: '2', title: 'Apoio: Luto (Dona Maria)', status: 'todo', priority: 'medium', assignee: 'Equipe Social' },
  { id: '3', title: 'Mentoria: Jovens Liderança', status: 'in-progress', priority: 'high', assignee: 'Juliana R.' },
  { id: '4', title: 'Curso Noivos: Finalizado', status: 'done', priority: 'low', assignee: 'Pr. Anderson' },
];

export const MOCK_TEAMS: Team[] = [
  { id: '1', name: 'Ministério de Louvor', leader: 'Ricardo Silva', members: 18, activeProject: 'Gravação de EP', icon: 'music' },
  { id: '2', name: 'Ação Social', leader: 'Helena Mendes', members: 42, activeProject: 'Mutirão de Natal', icon: 'heart' },
  { id: '3', name: 'Ministério Infantil', leader: 'Bruno Costa', members: 25, activeProject: 'EBF 2024', icon: 'baby' },
];
