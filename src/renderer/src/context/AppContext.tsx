import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppData, AutonPath } from '../models';

interface AppContextType {
  data: AppData;
  setData: React.Dispatch<React.SetStateAction<AppData>>;
  addPath: (path: AutonPath) => void;
  deletePath: (id: string) => void;
  updatePath: (id: string, updates: Partial<AutonPath>) => void;
  updateApiKey: (key: string) => void;
  importPaths: () => Promise<void>;
  exportPaths: () => Promise<void>;
  loading: boolean;
}

const defaultData: AppData = { tbaApiKey: '', paths: [] };
const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [loading, setLoading] = useState(true);

  // Load initially
  useEffect(() => {
    async function load() {
      try {
        const loadedData = await window.api.loadAppData();
        setData(loadedData);
      } catch (err) {
        console.error("Failed to load app data:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  // Save whenever data changes
  useEffect(() => {
    if (!loading) {
      window.api.saveAppData(data).catch(err => {
        console.error("Failed to save app data:", err);
      });
    }
  }, [data, loading]);

  const addPath = (path: AutonPath) => setData(prev => ({ ...prev, paths: [...prev.paths, path] }));
  const deletePath = (id: string) => setData(prev => ({ ...prev, paths: prev.paths.filter(p => p.id !== id) }));
  
  const updatePath = (id: string, updates: Partial<AutonPath>) => {
    setData(prev => ({
      ...prev,
      paths: prev.paths.map(p => p.id === id ? { ...p, ...updates } : p)
    }));
  };

  const importPaths = async () => {
    const importedData = await window.api.importAppData();
    if (importedData && importedData.paths) {
      setData(prev => {
        const existingIds = new Set(prev.paths.map(p => p.id));
        const newPaths = importedData.paths.filter((p: AutonPath) => !existingIds.has(p.id));
        return { ...prev, paths: [...prev.paths, ...newPaths] };
      });
    }
  };

  const exportPaths = async () => {
    await window.api.exportAppData(data);
  };

  const updateApiKey = (key: string) => setData(prev => ({ ...prev, tbaApiKey: key }));

  return (
    <AppContext.Provider value={{ data, setData, addPath, deletePath, updatePath, importPaths, exportPaths, updateApiKey, loading }}>
      {!loading && children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
