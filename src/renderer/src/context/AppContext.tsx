import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppData, AutonPath, TBATeam } from '../models';

interface AppContextType {
  data: AppData;
  setData: React.Dispatch<React.SetStateAction<AppData>>;
  addPath: (path: AutonPath) => void;
  addPaths: (paths: AutonPath[]) => void;
  deletePath: (id: string) => void;
  updatePath: (id: string, updates: Partial<AutonPath>) => void;
  updateApiKey: (key: string) => void;
  importPaths: () => Promise<void>;
  exportPaths: () => Promise<void>;
  loading: boolean;
  // Persistent UI state
  eventCode: string;
  setEventCode: (code: string) => void;
  tbaTeams: TBATeam[];
  setTbaTeams: (teams: TBATeam[]) => void;
  avatars: Record<number, string>;
  fetchTeamAvatar: (teamNumber: number) => Promise<void>;
}

const defaultData: AppData = { tbaApiKey: '', paths: [] };
const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(defaultData);
  const [loading, setLoading] = useState(true);
  
  // Persistent UI state
  const [eventCode, setEventCode] = useState('');
  const [tbaTeams, setTbaTeams] = useState<TBATeam[]>([]);
  const [avatars, setAvatars] = useState<Record<number, string>>({});

  const fetchTeamAvatar = async (teamNumber: number) => {
    if (avatars[teamNumber]) return;
    const apiKey = data.tbaApiKey;
    if (!apiKey) return;

    try {
      const year = new Date().getFullYear();
      const res = await fetch(`https://www.thebluealliance.com/api/v3/team/frc${teamNumber}/media/${year}`, {
        headers: { 
          'X-TBA-Auth-Key': apiKey,
          'Accept': 'application/json'
        }
      });
      if (res.ok) {
        const media = await res.json();
        const avatarObj = media.find((item: any) => item.type === 'avatar');
        
        if (avatarObj && avatarObj.details && avatarObj.details.base64Image) {
          const avatarDataUri = `data:image/png;base64,${avatarObj.details.base64Image}`;
          setAvatars(prev => ({ ...prev, [teamNumber]: avatarDataUri }));
        }
      }
    } catch (e) {
      console.error(`Failed to fetch avatar for ${teamNumber}`, e);
    }
  };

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
  const addPaths = (paths: AutonPath[]) => setData(prev => ({ ...prev, paths: [...prev.paths, ...paths] }));
  const deletePath = (id: string) => setData(prev => ({ ...prev, paths: prev.paths.filter(p => p.id !== id) }));
  
  const updatePath = (id: string, updates: Partial<AutonPath>) => {
    setData(prev => ({
      ...prev,
      paths: prev.paths.map(p => p.id === id ? { ...p, ...updates } : p)
    }));
  };

  const importPaths = async () => {
    const importedData = await window.api.importAppData();
    if (!importedData) return;
    
    if (importedData.error) {
      alert(`Import failed: ${importedData.error}`);
      return;
    }
    
    if (importedData.paths) {
      setData(prev => {
        const existingIds = new Set(prev.paths.map(p => p.id));
        const newPaths = importedData.paths
          .filter((p: AutonPath) => !existingIds.has(p.id || ''))
          .map((p: AutonPath) => ({
            ...p,
            id: p.id || crypto.randomUUID(), // Generate ID if missing
            createdAt: p.createdAt || Date.now(),
          }));
        return { ...prev, paths: [...prev.paths, ...newPaths] };
      });
    }
  };

  const exportPaths = async () => {
    await window.api.exportAppData(data);
  };

  const updateApiKey = (key: string) => setData(prev => ({ ...prev, tbaApiKey: key }));

  return (
    <AppContext.Provider value={{ 
      data, setData, addPath, addPaths, deletePath, updatePath, importPaths, exportPaths, updateApiKey, loading,
      eventCode, setEventCode, tbaTeams, setTbaTeams, avatars, fetchTeamAvatar
    }}>
      {loading ? (
        <div style={{ display: 'flex', height: '100vh', width: '100vw', alignItems: 'center', justifyContent: 'center', background: '#0f172a', color: 'white', fontFamily: 'Inter' }}>
          Loading Tactical Setup...
        </div>
      ) : children}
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
