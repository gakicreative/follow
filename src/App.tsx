/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import Layout from './components/Layout';
import DashboardView from './views/DashboardView';
import TeamsView from './views/TeamsView';
import CalendarView from './views/CalendarView';
import TasksView from './views/TasksView';
import PerformanceView from './views/PerformanceView';
import FeedView from './views/FeedView';
import LoginView from './views/LoginView';
import ProfileView from './views/ProfileView';
import { View } from './types';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const [currentView, setCurrentView] = React.useState<View>('dashboard');
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <LoginView />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <DashboardView onViewChange={setCurrentView} />;
      case 'teams':
        return <TeamsView />;
      case 'calendar':
        return <CalendarView />;
      case 'tasks':
        return <TasksView />;
      case 'performance':
        return <PerformanceView />;
      case 'feed':
        return <FeedView />;
      case 'profile':
        return <ProfileView />;
      default:
        return <DashboardView onViewChange={setCurrentView} />;
    }
  };

  return (
    <Layout currentView={currentView} onViewChange={setCurrentView}>
      {renderView()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

