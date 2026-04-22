import { useState } from 'react';
import { AppProvider } from './context/AppContext';
import { Sidebar } from './components/Sidebar';
import { OrganizerView } from './components/OrganizerView';
import { CanvasField } from './components/CanvasField';
import styles from './styles.module.css';

function MainApp() {
  const [currentView, setCurrentView] = useState<'organizer' | 'editor'>('organizer');
  const [activeTeam, setActiveTeam] = useState<number | null>(null);

  // Used only when loading a path to edit it. If null, we are creating a new path.
  const [editorActivePathId, setEditorActivePathId] = useState<string | null>(null);

  const handleEditPath = (id: string) => {
    setEditorActivePathId(id);
    setCurrentView('editor');
  };

  const handleCreateNew = () => {
    setEditorActivePathId(null);
    setCurrentView('editor');
  };

  const handleCloseEditor = () => {
    setCurrentView('organizer');
  };

  if (currentView === 'editor') {
    return (
      <CanvasField 
        activePathId={editorActivePathId}
        onClose={handleCloseEditor}
        prefillTeam={activeTeam}
      />
    );
  }

  return (
    <div className={styles.appContainer}>
      <Sidebar 
        activeTeam={activeTeam}
        setActiveTeam={setActiveTeam}
      />
      <OrganizerView 
        activeTeam={activeTeam}
        onCreateNew={handleCreateNew}
        onEdit={handleEditPath}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainApp />
    </AppProvider>
  );
}
