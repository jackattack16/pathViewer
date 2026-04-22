import React, { useRef, useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Point2D, AutonPath } from '../models';
import { simplifyPath } from '../utils/rdp';
import { drawCatmullRomSpline } from '../utils/catmullRom';
import styles from '../styles.module.css';
import fieldUrl from '../assets/field26.png';

interface Props {
  activePathId: string | null;
  onClose: () => void;
  prefillTeam: number | null;
}

export function CanvasField({ activePathId, onClose, prefillTeam }: Props) {
  const { data, addPath } = useAppContext();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [epsilon, setEpsilon] = useState(2.0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentRawPoints, setCurrentRawPoints] = useState<Point2D[]>([]);
  const [simplifiedPoints, setSimplifiedPoints] = useState<Point2D[] | null>(null);

  // Dialog State
  const [showDialog, setShowDialog] = useState(false);
  const [newPathName, setNewPathName] = useState('');
  const [newPathTeam, setNewPathTeam] = useState(prefillTeam ? prefillTeam.toString() : '');
  const [newPathNotes, setNewPathNotes] = useState('');

  const FIELD_WIDTH = 1000;
  const FIELD_HEIGHT = 500;

  // On mount, if we load an active path, populate it
  useEffect(() => {
    if (activePathId) {
      const p = data.paths.find(x => x.id === activePathId);
      if (p) {
        setSimplifiedPoints(p.points);
        // don't immediately pop dialog if just viewing
      }
    }
  }, [activePathId]);

  useEffect(() => {
    redraw();
  }, [data.paths, currentRawPoints, simplifiedPoints, activePathId]);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // If editing existing or looking at simplified points
    if (simplifiedPoints && !isDrawing) {
      ctx.strokeStyle = 'hsl(var(--primary))';
      ctx.lineWidth = 4;
      drawCatmullRomSpline(ctx, simplifiedPoints);

      if (simplifiedPoints.length > 0) {
        ctx.fillStyle = 'hsl(var(--destructive))';
        ctx.beginPath();
        ctx.arc(simplifiedPoints[0].x, simplifiedPoints[0].y, 6, 0, Math.PI * 2);
        ctx.fill();
        
        // draw end dot differently
        ctx.fillStyle = 'hsl(var(--primary))';
        const last = simplifiedPoints[simplifiedPoints.length - 1];
        ctx.beginPath();
        ctx.arc(last.x, last.y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw active motion line
    if (isDrawing && currentRawPoints.length > 0) {
      ctx.strokeStyle = 'hsl(var(--ring))';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(currentRawPoints[0].x, currentRawPoints[0].y);
      for (let i = 1; i < currentRawPoints.length; i++) {
        ctx.lineTo(currentRawPoints[i].x, currentRawPoints[i].y);
      }
      ctx.stroke();
    }
  };

  const getCoordinates = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsDrawing(true);
    setSimplifiedPoints(null);
    setCurrentRawPoints([getCoordinates(e)]);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    setCurrentRawPoints(prev => [...prev, getCoordinates(e)]);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDrawing) return;
    setIsDrawing(false);
    (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    
    if (currentRawPoints.length > 2) {
      const simplified = simplifyPath(currentRawPoints, epsilon);
      setSimplifiedPoints(simplified);
      
      // If creating new path, pop dialog automatically
      if (!activePathId) {
        setShowDialog(true);
      }
    } else {
      setCurrentRawPoints([]);
    }
  };

  const handleSavePath = () => {
    if (!simplifiedPoints || !newPathName) return;
    const newPath: AutonPath = {
      id: crypto.randomUUID(),
      name: newPathName,
      teamNumber: parseInt(newPathTeam, 10) || 0,
      eventCode: data.tbaApiKey ? 'local' : 'local',
      notes: newPathNotes,
      points: simplifiedPoints,
      createdAt: Date.now()
    };
    addPath(newPath);
    setShowDialog(false);
    onClose();
  };

  // For now we only support 'Create New' or 'View'.
  // Overwrite logic would be implemented here in the future if Context is expanded.

  return (
    <div className={styles.canvasWrapper} ref={containerRef}>
      
      {/* Editor overlay header */}
      <div className={styles.editorHeader}>
        <button className={styles.buttonOutline} onClick={onClose}>
          ← Organizer 
        </button>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label className={styles.label} style={{ margin: 0 }}>Smoothing Threshold (Epsilon): {epsilon.toFixed(1)}</label>
          <input 
            type="range" min="0.5" max="10" step="0.5" 
            value={epsilon} onChange={e => setEpsilon(parseFloat(e.target.value))} 
            style={{ width: '150px' }}
          />
        </div>
        {!activePathId && simplifiedPoints && !showDialog && (
          <button className={styles.button} onClick={() => setShowDialog(true)}>
            Save Route
          </button>
        )}
      </div>

      <canvas
        ref={canvasRef}
        width={FIELD_WIDTH}
        height={FIELD_HEIGHT}
        className={styles.canvas}
        style={{ backgroundImage: `url(${fieldUrl})` }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />

      {showDialog && (
        <div className={styles.pathDialogOverlay}>
          <div className={styles.pathDialog} style={{ borderRadius: 'var(--radius)' }}>
            <h2 className={styles.cardTitle} style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Save Custom Path</h2>
            
            <div style={{ marginBottom: '12px' }}>
              <label className={styles.label}>Route Title</label>
              <input autoFocus className={styles.input} value={newPathName} onChange={e => setNewPathName(e.target.value)} />
            </div>
            
            <div style={{ marginBottom: '12px' }}>
              <label className={styles.label}>Assigned Team Number</label>
              <input className={styles.input} type="number" value={newPathTeam} onChange={e => setNewPathTeam(e.target.value)} />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label className={styles.label}>Tactical Notes</label>
              <textarea className={styles.textarea} value={newPathNotes} onChange={e => setNewPathNotes(e.target.value)} rows={3} />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className={styles.buttonGhost} onClick={() => setShowDialog(false)}>Cancel</button>
              <button className={styles.button} onClick={handleSavePath}>Commit Record</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
