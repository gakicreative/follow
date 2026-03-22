export type View = 'dashboard' | 'teams' | 'calendar' | 'tasks' | 'performance' | 'feed' | 'profile';

export interface Post {
  id: string;
  author: {
    name: string;
    role: string;
    avatar: string;
  };
  content: string;
  image?: string;
  likes: number;
  comments: number;
  timestamp: string;
}

export interface Task {
  id: string;
  title: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  assignee: string;
}

export interface Team {
  id: string;
  name: string;
  leader: string;
  members: number;
  activeProject: string;
  icon: string;
}
