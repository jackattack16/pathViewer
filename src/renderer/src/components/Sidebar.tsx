import { useState, useMemo, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { AutonPath } from '../models';
import { fetchEventTeams } from '../services/tba';
import { Icons } from './Icons';
import { generatePathDesignation } from '../utils/pathNaming';
import { HelpSection } from './HelpSection';

import styles from '../styles.module.css';

interface Props {
  activeTeam: number | null;
  setActiveTeam: (team: number | null) => void;
}

export function Sidebar({ activeTeam, setActiveTeam }: Props) {
  const { data, updateApiKey, importPaths, exportPaths, eventCode, setEventCode, tbaTeams, setTbaTeams, avatars, fetchTeamAvatar, addPaths } = useAppContext();
  
  const [apiKeyInput, setApiKeyInput] = useState(data.tbaApiKey);
  const [loadingTba, setLoadingTba] = useState(false);
  const [teamSearch, setTeamSearch] = useState('');
  const [showHelp, setShowHelp] = useState(false);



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

  // Filter based on search
  const filteredTeams = useMemo(() => {
    const q = teamSearch.toLowerCase();
    return allTeams.filter(t => 
      t.number.toString().includes(q) || 
      t.name.toLowerCase().includes(q)
    );
  }, [allTeams, teamSearch]);

  // Fetch avatars for all teams
  useEffect(() => {
    const handleClearTeam = () => setActiveTeam(null);
    window.addEventListener('clearTeamFilter', handleClearTeam);
    return () => window.removeEventListener('clearTeamFilter', handleClearTeam);
  }, [setActiveTeam]);

  useEffect(() => {
    if (data.tbaApiKey) {
      allTeams.forEach(team => {
        fetchTeamAvatar(team.number);
      });
    }
  }, [allTeams, data.tbaApiKey]);

  return (
    <div className={styles.sidebar}>
       <div className={styles.sidebarHeader}>
         <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
           <Icons.Home />
           <h1>Auto Path Organizer</h1>
         </div>
         <button 
           className={styles.toolButton} 
           onClick={() => setShowHelp(true)}
           title="Help & Guide"
         >
           <Icons.Help />
         </button>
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
            <button className={styles.button} onClick={handleFetchTba} disabled={loadingTba} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <Icons.Sync /> Sync
            </button>
          </div>
        </div>

        {/* Team Selector */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', marginTop: '16px' }}>
            <label className={styles.label} style={{ margin: 0 }}>Active Teams</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <div style={{ position: 'absolute', left: '8px', opacity: 0.3 }}>
                <Icons.Search />
              </div>
              <input 
                placeholder="Search..." 
                className={styles.input} 
                style={{ height: '28px', fontSize: '11px', width: '100px', paddingLeft: '28px' }}
                value={teamSearch}
                onChange={e => setTeamSearch(e.target.value)}
              />
            </div>
          </div>
          
          <div style={{ flex: 1, overflowY: 'auto', paddingRight: '4px' }}>
            {filteredTeams.length === 0 ? (
              <div style={{ fontSize: '0.875rem', color: 'hsl(var(--muted-foreground))' }}>No teams found</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {filteredTeams.map(team => (
                  <div 
                    key={team.number}
                    className={`${styles.teamItem} ${activeTeam === team.number ? styles.teamItemActive : ''}`}
                    onClick={() => setActiveTeam(team.number)}
                  >
                    {avatars[team.number] ? (
                      <img src={avatars[team.number]} className={styles.teamAvatar} alt="" />
                    ) : (
                      <div className={styles.teamAvatar} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px' }}>
                        {team.number}
                      </div>
                    )}
                    <span style={{ fontWeight: 500 }}>{team.number}</span>
                    <span style={{ opacity: 0.6, fontSize: '11px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {team.name}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Storage Controls */}
        <div style={{ paddingTop: '20px', borderTop: '1px solid hsl(var(--border))' }}>
          <label className={styles.label}>Import/Export Trajectories</label>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className={styles.buttonOutline} onClick={() => importPaths()} style={{ flex: 1, display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
              <Icons.Import /> JSON
            </button>
            <button className={styles.buttonOutline} onClick={() => exportPaths()} style={{ flex: 1, display: 'flex', gap: '8px', alignItems: 'center', justifyContent: 'center' }}>
              <Icons.Export /> Export
            </button>
          </div>
        </div>
      </div>



       {showHelp && <HelpSection onClose={() => setShowHelp(false)} />}
     </div>
   );
}
