import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { AutonPath } from '../models';
import styles from '../styles.module.css';
import { Icons } from './Icons';
import { drawCatmullRomSpline } from '../utils/catmullRom';

interface Props {
  activeTeam: number | null;
  onCreateNew: () => void;
  onEdit: (id: string) => void;
}

function PathThumbnail({ path }: { path: AutonPath }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== 280 * dpr) canvas.width = 280 * dpr;
    if (canvas.height !== 140 * dpr) canvas.height = 140 * dpr;

    // Mini field proportions. Using 280x140 ratio.
    const scaleX = 280 / 1000;
    const scaleY = 140 / 500;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);

    if (path.points.length === 0) return;

    ctx.strokeStyle = '#60a5fa'; // Bright blue
    ctx.lineWidth = 3 / scaleX;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    ctx.save();
    ctx.scale(scaleX, scaleY);
    drawCatmullRomSpline(ctx, path.points);
    ctx.restore();

    // Start dot
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(path.points[0].x * scaleX, path.points[0].y * scaleY, 4, 0, Math.PI*2);
    ctx.fill();

  }, [path]);

  return (
    <canvas 
      ref={canvasRef} 
      width={280} 
      height={140} 
      className={styles.thumbnailCanvas}
      style={{ width: '100%', height: '120px' }}
    />
  );
}


export function OrganizerView({ activeTeam, onCreateNew, onEdit }: Props) {
  const { data, deletePath, addPath, updatePath, avatars } = useAppContext();

  // Search & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest'|'name'>('newest');

  // Metadata Dialog State
  const [editMetaId, setEditMetaId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editTeam, setEditTeam] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const filteredPaths = useMemo(() => {
    let list = data.paths.filter(p => !activeTeam || p.teamNumber === activeTeam);
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      list = list.filter(p => 
        p.name.toLowerCase().includes(q) || 
        p.notes.toLowerCase().includes(q) ||
        (p.tags && p.tags.some(t => t.toLowerCase().includes(q)))
      );
    }
    
    list.sort((a, b) => {
       if (sortBy === 'newest') {
          return (b.createdAt || 0) - (a.createdAt || 0);
       } else {
          return a.name.localeCompare(b.name);
       }
    });
    
    return list;
  }, [data.paths, activeTeam, searchQuery, sortBy]);

  const { fetchTeamAvatar } = useAppContext();
  useEffect(() => {
    filteredPaths.forEach(p => {
      fetchTeamAvatar(p.teamNumber);
    });
  }, [filteredPaths, data.tbaApiKey]);

  const handleDuplicate = (e: React.MouseEvent, p: AutonPath) => {
    e.stopPropagation();
    addPath({
      ...p,
      id: crypto.randomUUID(),
      name: `${p.name} (Copy)`,
      createdAt: Date.now()
    });
  }

  const openMetaEditor = (e: React.MouseEvent, p: AutonPath) => {
    e.stopPropagation();
    setEditMetaId(p.id);
    setEditName(p.name);
    setEditTeam(p.teamNumber.toString());
    setEditNotes(p.notes);
  }

  const saveMetaEdit = () => {
    if (editMetaId) {
       updatePath(editMetaId, { 
         name: editName, 
         teamNumber: parseInt(editTeam, 10) || 0, 
         notes: editNotes 
       });
    }
    setEditMetaId(null);
  }

  return (
    <div className={styles.contentArea} style={{ position: 'relative' }}>
      
      {/* Header & Controls */}
      <div className={styles.headerRow}>
        <div>
          <h2 className={styles.pageTitle} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {activeTeam ? `Team ${activeTeam}` : 'All Autons'}
          </h2>
          <p style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem', marginTop: '4px' }}>
            {filteredPaths.length} routes matching query.
          </p>
        </div>
        
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <div style={{ position: 'absolute', left: '10px', opacity: 0.4 }}>
              <Icons.Search />
            </div>
            <input 
              className={styles.input} 
              placeholder="Search paths..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{ width: '200px', paddingLeft: '34px' }}
            />
          </div>

          <select 
             className={styles.input} 
             value={sortBy} 
             onChange={e => setSortBy(e.target.value as 'newest'|'name')}
             style={{ width: '130px' }}
          >
            <option value="newest">Newest First</option>
            <option value="name">Alphabetical</option>
          </select>

          <button className={styles.button} onClick={onCreateNew} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Icons.Plus /> Create Path
          </button>
        </div>
      </div>

      {/* Grid */}
      <div className={styles.cardGrid}>
        {filteredPaths.map(p => (
          <div key={p.id} className={styles.card} onClick={() => onEdit(p.id)}>
            <div className={styles.cardHeader} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              {avatars[p.teamNumber] ? (
                <img src={avatars[p.teamNumber]} className={styles.teamAvatar} style={{ width: '32px', height: '32px' }} alt="" />
              ) : (
                <div className={styles.teamAvatar} style={{ width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', flexShrink: 0 }}>
                  {p.teamNumber}
                </div>
              )}
              <div style={{ minWidth: 0 }}>
                <h3 className={styles.cardTitle}>{p.name}</h3>
                <p className={styles.cardDescription}>{p.notes || "No notes provided."}</p>
              </div>
            </div>
            
            <div className={styles.cardContent}>
              <PathThumbnail path={p} />
            </div>

            <div className={styles.cardFooter}>
              <button 
                className={`${styles.button} ${styles.buttonGhost}`}
                style={{ padding: '0 10px', height: '30px', display: 'flex', gap: '6px', alignItems: 'center' }}
                onClick={(e) => openMetaEditor(e, p)}
              >
                <Icons.Edit /> Edit
              </button>
              <button 
                className={`${styles.button} ${styles.buttonGhost}`}
                style={{ padding: '0 10px', height: '30px', display: 'flex', gap: '6px', alignItems: 'center' }}
                onClick={(e) => handleDuplicate(e, p)}
              >
                <Icons.Copy /> Duplicate
              </button>
              <div style={{ flex: 1 }} />
              <button 
                className={`${styles.button} ${styles.buttonGhost}`} 
                onClick={(e) => { e.stopPropagation(); deletePath(p.id); }}
                style={{ color: 'hsl(var(--destructive))', padding: '0 10px', height: '30px', display: 'flex', gap: '6px', alignItems: 'center' }}
              >
                <Icons.Trash /> Delete
              </button>
            </div>
          </div>
        ))}
        {filteredPaths.length === 0 && (
          <div style={{ color: 'hsl(var(--muted-foreground))', fontSize: '0.875rem' }}>
            No trajectories found.
          </div>
        )}
      </div>

      {/* Metadata Edit Overlay */}
      {editMetaId && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div style={{
             background: 'hsl(var(--card))', padding: '24px', borderRadius: 'var(--radius)', 
             width: '400px', border: '1px solid hsl(var(--border))', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)'
          }}>
            <h2 className={styles.cardTitle} style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Edit Metadata</h2>
            <div style={{ marginBottom: '12px' }}>
              <label className={styles.label}>Route Title</label>
              <input autoFocus className={styles.input} value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            <div style={{ marginBottom: '12px' }}>
              <label className={styles.label}>Assigned Team Number</label>
              <input className={styles.input} type="number" value={editTeam} onChange={e => setEditTeam(e.target.value)} />
            </div>
            <div style={{ marginBottom: '24px' }}>
              <label className={styles.label}>Notes</label>
              <textarea className={styles.textarea} value={editNotes} onChange={e => setEditNotes(e.target.value)} rows={3} />
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className={styles.buttonCancel} onClick={() => setEditMetaId(null)}>Cancel</button>
              <button className={styles.button} onClick={saveMetaEdit}>Save Changes</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
