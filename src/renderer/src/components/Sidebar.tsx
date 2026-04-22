import { useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { fetchEventTeams } from '../services/tba';
import { TBATeam } from '../models';
import styles from '../styles.module.css';

interface Props {
  activeTeam: number | null;
  setActiveTeam: (team: number | null) => void;
}

export function Sidebar({ activeTeam, setActiveTeam }: Props) {
  const { data, updateApiKey, importPaths, exportPaths } = useAppContext();
  
  const [apiKeyInput, setApiKeyInput] = useState(data.tbaApiKey);
  const [eventCode, setEventCode] = useState('');
  const [tbaTeams, setTbaTeams] = useState<TBATeam[]>([]);
  const [loadingTba, setLoadingTba] = useState(false);

  const handleFetchTba = async () => {
    if (!eventCode || !apiKeyInput) return;
    updateApiKey(apiKeyInput);
    setLoadingTba(true);
    try {
      const teams = await fetchEventTeams(eventCode, apiKeyInput);
      setTbaTeams(teams);
    } catch (e) {
      alert("Failed to fetch TBA teams");
    } finally {
      setLoadingTba(false);
    }
  };

  // Compile unique teams from paths + TBA
  const allTeams = useMemo(() => {
    const map = new Map<number, { name: string }>();
    
    // Auto-derive from saved paths
    data.paths.forEach(p => {
      if (!map.has(p.teamNumber)) map.set(p.teamNumber, { name: `Team ${p.teamNumber}` });
    });
    
    // Auto-derive from TBA
    tbaTeams.forEach(t => {
      map.set(t.team_number, { name: t.nickname });
    });

    return Array.from(map.entries())
      .map(([num, meta]) => ({ number: num, name: meta.name }))
      .sort((a, b) => a.number - b.number);
  }, [data.paths, tbaTeams]);

  return (
    <div className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <h1>Tactical Organizer</h1>
      </div>

      <div className={styles.sidebarContent}>
        {/* TBA Sync */}
        <div style={{ paddingBottom: '16px', borderBottom: '1px solid hsl(var(--border))' }}>
          <label className={styles.label}>TBA Integration</label>
          <input 
            type="password" 
            className={styles.input} 
            style={{ marginBottom: '8px' }}
            placeholder="TBA API Key"
            value={apiKeyInput}
            onChange={e => setApiKeyInput(e.target.value)}
            onBlur={() => updateApiKey(apiKeyInput)}
          />
          <div style={{ display: 'flex', gap: '8px' }}>
            <input 
              className={styles.input} 
              placeholder="Event Code" 
              value={eventCode}
              onChange={e => setEventCode(e.target.value)}
            />
            <button className={styles.button} onClick={handleFetchTba} disabled={loadingTba}>
              Sync
            </button>
          </div>
        </div>

        {/* Team Selector */}
        <div>
          <label className={styles.label}>Active Teams</label>
          {allTeams.length === 0 ? (
            <div style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))' }}>No teams available</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {allTeams.map(team => (
                <div 
                  key={team.number}
                  className={`${styles.teamItem} ${activeTeam === team.number ? styles.teamItemActive : ''}`}
                  onClick={() => setActiveTeam(team.number)}
                >
                  {team.number} &mdash; <span style={{ opacity: 0.8 }}>{team.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Storage Controls */}
        <div style={{ marginTop: 'auto', paddingTop: '20px', borderTop: '1px solid hsl(var(--border))' }}>
          <label className={styles.label}>Storage & Backup</label>
          <div style={{ display: 'flex', gap: '8px', flexDirection: 'column' }}>
            <button className={styles.buttonOutline} onClick={() => importPaths()}>
              Import Data (.json)
            </button>
            <button className={styles.buttonOutline} onClick={() => exportPaths()}>
              Export Local Setup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
