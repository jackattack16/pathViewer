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

const REGIONS = [
  { name: "Blue Outpost", type: "rect", x: 0, y: 4.8, w: 1.5, h: 2.2 },
  { name: "Red Outpost", type: "rect", x: 15, y: 1.2, w: 1.5, h: 2.2 },
  { name: "Blue Depot", type: "rect", x: 0, y: .5, w: 2.5, h: 1.5 },
  { name: "Red Depot", type: "rect", x: 14.04, y: 6.2, w: 2.5, h: 1.5 },
  { name: "Blue Hub", type: "circle", x: 3.75, y: 4.105, r: 1.1 },
  { name: "Red Hub", type: "circle", x: 13.0, y: 4.105, r: 1.1 },
  { name: "Trench", type: "rect", x: 4.2, y: 6.55, w: 1.2, h: 1.5 },
  { name: "Bump", type: "rect", x: 4.2, y: 4.6, w: 1.2, h: 2 },
  { name: "Trench", type: "rect", x: 4.2, y: 0.0, w: 1.2, h: 1.6 },
  { name: "Bump", type: "rect", x: 4.2, y: 1.6, w: 1.2, h: 2 },
  { name: "Trench", type: "rect", x: 11.1, y: 6.55, w: 1.2, h: 1.5 },
  { name: "Bump", type: "rect", x: 11.1, y: 4.6, w: 1.2, h: 2 },
  { name: "Trench", type: "rect", x: 11.1, y: 0.0, w: 1.2, h: 1.6 },
  { name: "Bump", type: "rect", x: 11.1, y: 1.6, w: 1.2, h: 2 },
  { name: "Neutral Zone", type: "rect", x: 5.5, y: 0, w: 5.5, h: 8.21 },
  { name: "Blue Alliance Zone", type: "rect", x: 0, y: 0, w: 4.25, h: 8.21 },
  { name: "Red Alliance Zone", type: "rect", x: 12.24, y: 0, w: 4.5, h: 8.21 },
];

function getRegionName(p: Point2D) {
  const mx = p.x * (16.54 / 1000);
  const my = p.y * (8.21 / 500);

  for (const r of REGIONS) {
    if (r.type === 'rect') {
      if (mx >= r.x && mx <= r.x + r.w! && my >= r.y && my <= r.y + r.h!) return r.name;
    } else if (r.type === 'circle') {
      const dist = Math.sqrt((mx - r.x) ** 2 + (my - r.y) ** 2);
      if (dist <= r.r!) return r.name;
    }
  }
  return "Unknown Area";
}

function generatePathDesignation(points: Point2D[]) {
  if (points.length === 0) return { name: "New Path", tags: [] };
  const start = getRegionName(points[0]);
  const end = getRegionName(points[points.length - 1]);
  
  // Collect all unique major regions visited
  const visited = new Set<string>();
  points.forEach(p => visited.add(getRegionName(p)));
  visited.delete("Unknown Area");
  
  const tags = Array.from(visited);
  const name = start === end ? `${start} Clear` : `${start} to ${end}`;
  
  return { name, tags };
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
  const [newPathTags, setNewPathTags] = useState<string[]>([]);

  const FIELD_WIDTH = 1000;
  const FIELD_HEIGHT = 500;

  // Paths color
  const PATH_COLOR = '#60a5fa'; // Bright blue
  const DRAWING_COLOR = '#fbbf24'; // Amber while drawing

  // On mount, if we load an active path, populate it
  useEffect(() => {
    if (activePathId) {
      const p = data.paths.find(x => x.id === activePathId);
      if (p) {
        setSimplifiedPoints(p.points);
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
      ctx.strokeStyle = PATH_COLOR;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawCatmullRomSpline(ctx, simplifiedPoints);

      if (simplifiedPoints.length > 0) {
        // Start point
        ctx.fillStyle = '#ef4444'; // Red for start
        ctx.beginPath();
        ctx.arc(simplifiedPoints[0].x, simplifiedPoints[0].y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // end dot
        const last = simplifiedPoints[simplifiedPoints.length - 1];
        ctx.fillStyle = '#10b981'; // Green for end
        ctx.beginPath();
        ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'white';
        ctx.stroke();
      }
    }

    // Draw active motion line
    if (isDrawing && currentRawPoints.length > 0) {
      ctx.strokeStyle = DRAWING_COLOR;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(currentRawPoints[0].x, currentRawPoints[0].y);
      for (let i = 1; i < currentRawPoints.length; i++) {
        ctx.lineTo(currentRawPoints[i].x, currentRawPoints[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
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
    // Prevent drawing if we are viewing an existing path
    if (activePathId) return;
    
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
      
      const { name, tags } = generatePathDesignation(simplified);
      setNewPathName(name);
      setNewPathTags(tags);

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
      eventCode: 'local',
      notes: newPathNotes,
      points: simplifiedPoints,
      tags: newPathTags,
      createdAt: Date.now()
    };
    addPath(newPath);
    setShowDialog(false);
    onClose();
  };

  // --- Whiteboard Logic ---
  const annotationRef = useRef<HTMLCanvasElement>(null);
  const [wbTool, setWbTool] = useState<'pencil' | 'eraser' | 'none'>('none');
  const [wbColor, setWbColor] = useState('#ffffff');
  const [isWbDrawing, setIsWbDrawing] = useState(false);
  const [wbPoints, setWbPoints] = useState<Point2D[]>([]);

  const startWbDrawing = (e: React.PointerEvent) => {
    if (wbTool === 'none') return;
    setIsWbDrawing(true);
    const { x, y } = getCoordinates(e);
    setWbPoints([{ x, y }]);
  };

  const drawWb = (e: React.PointerEvent) => {
    if (!isWbDrawing) return;
    const ctx = annotationRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoordinates(e);
    
    // Add point and draw smooth curve
    const newPoints = [...wbPoints, { x, y }];
    setWbPoints(newPoints);

    if (newPoints.length < 2) return;

    ctx.strokeStyle = wbTool === 'eraser' ? '#000000' : wbColor;
    ctx.lineWidth = wbTool === 'eraser' ? 30 : 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = wbTool === 'eraser' ? 'destination-out' : 'source-over';

    // Quadratic curve smoothing
    ctx.beginPath();
    ctx.moveTo(newPoints[0].x, newPoints[0].y);
    
    for (let i = 1; i < newPoints.length - 2; i++) {
      const xc = (newPoints[i].x + newPoints[i + 1].x) / 2;
      const yc = (newPoints[i].y + newPoints[i + 1].y) / 2;
      ctx.quadraticCurveTo(newPoints[i].x, newPoints[i].y, xc, yc);
    }
    
    // For the last 2 points
    if (newPoints.length > 2) {
      const last2 = newPoints[newPoints.length - 2];
      const last1 = newPoints[newPoints.length - 1];
      ctx.quadraticCurveTo(last2.x, last2.y, last1.x, last1.y);
    }
    
    ctx.stroke();
  };

  const stopWbDrawing = () => {
    if (!isWbDrawing) return;
    setIsWbDrawing(false);
    setWbPoints([]);
  };

  const clearWb = () => {
    const ctx = annotationRef.current?.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);
  };

  return (
    <div className={styles.canvasWrapper} ref={containerRef}>
      
      {/* HUD Header */}
      <div className={styles.editorHeader} style={{ position: 'absolute', top: '24px', left: '24px', width: 'auto', border: 'none', background: 'transparent', padding: 0 }}>
        <button className={styles.button} style={{ height: '44px', padding: '0 24px', borderRadius: '14px', background: 'rgba(24, 24, 27, 0.9)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.15)', fontSize: '14px', fontWeight: 600 }} onClick={onClose}>
          ← Back
        </button>
      </div>

      <div className={styles.canvasContainer}>
        <canvas
          ref={canvasRef}
          width={FIELD_WIDTH}
          height={FIELD_HEIGHT}
          className={`${styles.canvas} ${activePathId ? styles.canvasViewOnly : ''}`}
          style={{ backgroundImage: `url(${fieldUrl})` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        />
        
        <canvas
          ref={annotationRef}
          width={FIELD_WIDTH}
          height={FIELD_HEIGHT}
          className={styles.annotationCanvas}
          style={{ pointerEvents: wbTool === 'none' ? 'none' : 'auto' }}
          onPointerDown={startWbDrawing}
          onPointerMove={drawWb}
          onPointerUp={stopWbDrawing}
          onPointerLeave={stopWbDrawing}
        />
      </div>

      {/* Floating Whiteboard Bar */}
      {activePathId && (
        <div className={styles.floatingToolbar}>
          <div className={styles.toolbarSection}>
            <button 
              className={styles.toolButton} 
              style={{ background: 'rgba(255,255,255,0.05)', color: 'white', marginRight: '8px' }}
              onClick={onClose}
            >
              ← Back
            </button>
            <div className={styles.divider} />
            <button 
              className={`${styles.toolButton} ${wbTool === 'pencil' ? styles.toolButtonActive : ''}`}
              onClick={() => setWbTool(wbTool === 'pencil' ? 'none' : 'pencil')}
            >
              Draw
            </button>
            <button 
              className={`${styles.toolButton} ${wbTool === 'eraser' ? styles.toolButtonActive : ''}`}
              onClick={() => setWbTool(wbTool === 'eraser' ? 'none' : 'eraser')}
            >
              Eraser
            </button>
            <button className={styles.toolButton} onClick={clearWb}>
              Clear
            </button>
          </div>
          <div className={styles.divider} />
          <div className={styles.toolbarSection}>
            {['#ffffff', '#60a5fa', '#4ade80', '#f87171', '#facc15'].map(c => (
              <button 
                key={c}
                className={styles.colorCircle}
                style={{ background: c, border: wbColor === c ? '2px solid white' : 'none' }}
                onClick={() => { setWbColor(c); setWbTool('pencil'); }}
              />
            ))}
          </div>
        </div>
      )}

      {!activePathId && (
        <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 100 }}>
           <div className={styles.whiteboardTools} style={{ background: 'rgba(24, 24, 27, 0.8)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.1)' }}>
             <label className={styles.label} style={{ margin: 0, color: '#94a3b8' }}>Path Smoothing</label>
             <input 
                type="range" min="0.5" max="10" step="0.5" 
                value={epsilon} onChange={e => setEpsilon(parseFloat(e.target.value))} 
                style={{ width: '100px' }}
             />
             {simplifiedPoints && !showDialog && (
              <button className={styles.button} onClick={() => setShowDialog(true)}>Save</button>
             )}
           </div>
        </div>
      )}

      {showDialog && (
        <div className={styles.pathDialogOverlay}>
          <div className={styles.pathDialog}>
            <h2 className={styles.cardTitle} style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Save Route</h2>
            
            <div style={{ marginBottom: '12px' }}>
              <label className={styles.label}>Route Title</label>
              <input autoFocus className={styles.input} value={newPathName} onChange={e => setNewPathName(e.target.value)} />
            </div>
            
            <div style={{ marginBottom: '12px' }}>
              <label className={styles.label}>Team Number</label>
              <input className={styles.input} type="number" value={newPathTeam} onChange={e => setNewPathTeam(e.target.value)} />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label className={styles.label}>Notes</label>
              <textarea className={styles.textarea} value={newPathNotes} onChange={e => setNewPathNotes(e.target.value)} rows={3} />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button className={styles.buttonCancel} onClick={() => setShowDialog(false)}>Cancel</button>
              <button className={styles.button} onClick={handleSavePath}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

