import React, { useRef, useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Point2D, AutonPath } from '../models';
import { simplifyPath } from '../utils/rdp';
import { drawCatmullRomSpline } from '../utils/catmullRom';
import { Icons } from './Icons';
import { generatePathDesignation } from '../utils/pathNaming';
import styles from '../styles.module.css';
import fieldUrl from '../assets/field26.png';
import { FIELD_WIDTH, FIELD_HEIGHT, COLORS, WAYPOINT_RADIUS, WAYPOINT_HIT_RADIUS, WHITEBOARD_COLORS } from '../config';

interface Props {
  activePathId: string | null;
  onClose: () => void;
  prefillTeam: number | null;
}

export function CanvasField({ activePathId, onClose, prefillTeam }: Props) {
  const { data, addPath, updatePath } = useAppContext();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [epsilon, setEpsilon] = useState(2.0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentRawPoints, setCurrentRawPoints] = useState<Point2D[]>([]);
  const [simplifiedPoints, setSimplifiedPoints] = useState<Point2D[] | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [hoveredPointIndex, setHoveredPointIndex] = useState<number | null>(null);
  const [undoStack, setUndoStack] = useState<Point2D[][]>([]);
  const [redoStack, setRedoStack] = useState<Point2D[][]>([]);

  // Dialog State
  const [showDialog, setShowDialog] = useState(false);
  const [newPathName, setNewPathName] = useState('');
  const [newPathTeam, setNewPathTeam] = useState(prefillTeam ? prefillTeam.toString() : '');
  const [newPathNotes, setNewPathNotes] = useState('');
  const [newPathTags, setNewPathTags] = useState<string[]>([]);



  // Load active path when activePathId changes
  useEffect(() => {
    if (activePathId) {
      const p = data.paths.find(x => x.id === activePathId);
      if (p) {
        setSimplifiedPoints(p.points);
        setIsEditing(false);
      }
    } else {
      setIsEditing(false);
      setSimplifiedPoints(null);
    }
  }, [activePathId]);

  // Undo/Redo functions
  const pushToUndoStack = (points: Point2D[]) => {
    setUndoStack(prev => [...prev, points]);
    setRedoStack([]); // Clear redo stack on new action
  };

  const handleUndo = () => {
    // Handle undo during drawing (remove last point)
    if (isDrawing && currentRawPoints.length > 0) {
      setCurrentRawPoints(prev => {
        const newPoints = prev.slice(0, -1);
        if (newPoints.length > 0) {
          setUndoStack(prevUndo => [...prevUndo, prev]);
        }
        return newPoints;
      });
      return;
    }

    if (undoStack.length === 0) return;
    
    setUndoStack(prev => {
      const newStack = [...prev];
      const previousPoints = newStack.pop();
      
      if (previousPoints) {
        setRedoStack(prevRedo => [...prevRedo, simplifiedPoints || []]);
        if (simplifiedPoints) {
          setSimplifiedPoints(previousPoints);
          if (activePathId) {
            updatePath(activePathId, { points: previousPoints });
          }
        }
      }
      
      return newStack;
    });
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    
    setRedoStack(prev => {
      const newStack = [...prev];
      const nextPoints = newStack.pop();
      
      if (nextPoints) {
        setUndoStack(prevUndo => [...prevUndo, simplifiedPoints || []]);
        if (simplifiedPoints) {
          setSimplifiedPoints(nextPoints);
          if (activePathId) {
            updatePath(activePathId, { points: nextPoints });
          }
        }
      }
      
      return newStack;
    });
  };

  useEffect(() => {
    redraw();
    window.addEventListener('resize', redraw);
    return () => window.removeEventListener('resize', redraw);
  }, [data.paths, currentRawPoints, simplifiedPoints, activePathId, isDrawing, isEditing, hoveredPointIndex, draggingIndex]);

  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const actualWidth = Math.floor(rect.width * dpr);
    const actualHeight = Math.floor(rect.height * dpr);

    if (canvas.width !== actualWidth) canvas.width = actualWidth;
    if (canvas.height !== actualHeight) canvas.height = actualHeight;

    const annotationCanvas = annotationRef.current;
    if (annotationCanvas && (annotationCanvas.width !== actualWidth || annotationCanvas.height !== actualHeight)) {
      annotationCanvas.width = actualWidth;
      annotationCanvas.height = actualHeight;
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const drawScaleX = actualWidth / FIELD_WIDTH;
    const drawScaleY = actualHeight / FIELD_HEIGHT;
    ctx.scale(drawScaleX, drawScaleY);

    // If editing existing or looking at simplified points
    if (simplifiedPoints && !isDrawing) {
      // Draw path
      ctx.strokeStyle = isEditing ? COLORS.EDIT : COLORS.PATH;
      // Reverse draw scale so the line remains exactly 5 display pixels multiplied by DPR
      ctx.lineWidth = (5 * dpr) / drawScaleX;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      drawCatmullRomSpline(ctx, simplifiedPoints);

      // Draw waypoints if editing, viewing, or it's a new draft path
      if (isEditing || !activePathId) {
        simplifiedPoints.forEach((point, index) => {
          const isStart = index === 0;
          const isEnd = index === simplifiedPoints!.length - 1;
          const isHovered = hoveredPointIndex === index;
          const isDragging = draggingIndex === index;

          // Waypoint circle
          ctx.beginPath();
          // Keep circle size visually constant
          const currentRadius = isHovered || isDragging ? WAYPOINT_RADIUS + 2 : WAYPOINT_RADIUS;
          ctx.arc(point.x, point.y, currentRadius / drawScaleX, 0, Math.PI * 2);
          
          if (isDragging) {
            ctx.fillStyle = '#ef4444'; // Red while dragging
          } else if (isHovered) {
            ctx.fillStyle = '#f59e0b'; // Orange on hover
          } else if (isStart) {
            ctx.fillStyle = '#ef4444'; // Red for start
          } else if (isEnd) {
            ctx.fillStyle = '#10b981'; // Green for end
          } else {
            ctx.fillStyle = '#3b82f6'; // Blue for middle points
          }
          
          ctx.fill();
          ctx.strokeStyle = 'white';
          ctx.lineWidth = (2 * dpr) / drawScaleX;
          ctx.stroke();
        });
      } else {
        // Original start/end dots for non-editing view
        if (simplifiedPoints.length > 0) {
          // Start point
          ctx.fillStyle = '#ef4444'; // Red for start
          ctx.beginPath();
          ctx.arc(simplifiedPoints[0].x, simplifiedPoints[0].y, 7 / drawScaleX, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'white';
          ctx.lineWidth = (2 * dpr) / drawScaleX;
          ctx.stroke();
          
          // end dot
          const last = simplifiedPoints[simplifiedPoints.length - 1];
          ctx.fillStyle = '#10b981'; // Green for end
          ctx.beginPath();
          ctx.arc(last.x, last.y, 7 / drawScaleX, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'white';
          ctx.stroke();
        }
      }
    }

    // Draw active motion line
    if (isDrawing && currentRawPoints.length > 0) {
      ctx.strokeStyle = COLORS.DRAWING;
      ctx.lineWidth = (3 * dpr) / drawScaleX;
      ctx.setLineDash([5, 5]);
      drawCatmullRomSpline(ctx, currentRawPoints);
      ctx.setLineDash([]);
    }
  };

  const getCoordinates = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    // Calculate scaling correctly relative to logical size (FIELD_WIDTH / FIELD_HEIGHT)
    const scaleX = FIELD_WIDTH / rect.width;
    const scaleY = FIELD_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const getNearestWaypointIndex = (x: number, y: number): number | null => {
    if (!simplifiedPoints || simplifiedPoints.length === 0) return null;
    
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    
    // We want a hit radius of ~20 physical screen pixels
    const visualHitRadius = 20;
    const logicalHitRadius = visualHitRadius * (FIELD_WIDTH / rect.width);
    
    let minDist = logicalHitRadius;
    let nearestIndex: number | null = null;
    
    simplifiedPoints.forEach((point, index) => {
      const dist = Math.sqrt(Math.pow(point.x - x, 2) + Math.pow(point.y - y, 2));
      if (dist < minDist) {
        minDist = dist;
        nearestIndex = index;
      }
    });
    
    return nearestIndex;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const coords = getCoordinates(e);
    
    // If we have points, check for waypoint interaction first
    if (simplifiedPoints && (isEditing || !activePathId)) {
      const waypointIndex = getNearestWaypointIndex(coords.x, coords.y);
      if (waypointIndex !== null) {
        pushToUndoStack([...simplifiedPoints]);
        setDraggingIndex(waypointIndex);
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        return;
      }
      
      // If we are in 'view/edit' mode and clicked background, just ignore to avoid clearing
      if (activePathId) return;
    }
    
    // Don't start a new drawing if viewing an existing one without edit mode
    if (activePathId && !isEditing) return;
    
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    setIsDrawing(true);
    setSimplifiedPoints(null);
    setCurrentRawPoints([coords]);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    // Handle waypoint dragging
    if (draggingIndex !== null && simplifiedPoints) {
      const coords = getCoordinates(e);
      const newPoints = [...simplifiedPoints];
      newPoints[draggingIndex] = coords;
      setSimplifiedPoints(newPoints);
      return;
    }
    
    // Handle hover effect on waypoints when editing
    if (activePathId && isEditing && simplifiedPoints) {
      const coords = getCoordinates(e);
      const hovered = getNearestWaypointIndex(coords.x, coords.y);
      setHoveredPointIndex(hovered);
    }
    
    if (!isDrawing) return;
    const coords = getCoordinates(e);
    setCurrentRawPoints(prev => {
      if (prev.length > 0) {
        const last = prev[prev.length - 1];
        const dist = Math.hypot(coords.x - last.x, coords.y - last.y);
        if (dist < 3) return prev; // Sensitivity threshold for smoothness
      }
      return [...prev, coords];
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    // Handle end of waypoint drag
    if (draggingIndex !== null) {
      setDraggingIndex(null);
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      
      // Save the updated path points
      if (activePathId && simplifiedPoints) {
        updatePath(activePathId, { points: simplifiedPoints });
      }
      return;
    }
    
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
    
    if (activePathId && isEditing) {
      // Update existing path
      updatePath(activePathId, { 
        name: newPathName, 
        teamNumber: parseInt(newPathTeam, 10) || 0, 
        notes: newPathNotes, 
        points: simplifiedPoints 
      });
      setIsEditing(false);
      setShowDialog(false);
    } else {
      // Create new path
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
    }
  };

  const handleStartEditing = () => {
    setIsEditing(true);
    if (activePathId) {
      const p = data.paths.find(x => x.id === activePathId);
      if (p) {
        setNewPathName(p.name);
        setNewPathTeam(p.teamNumber.toString());
        setNewPathNotes(p.notes || '');
        setNewPathTags(p.tags || []);
      }
    }
  };

  const handleCancelEditing = () => {
    setIsEditing(false);
    if (activePathId) {
      const p = data.paths.find(x => x.id === activePathId);
      if (p) {
        setSimplifiedPoints(p.points);
      }
    }
  };

  // --- Whiteboard Logic ---
  const annotationRef = useRef<HTMLCanvasElement>(null);
  const [wbTool, setWbTool] = useState<'pencil' | 'eraser' | 'none'>('none');
  const [wbColor, setWbColor] = useState('#ffffff');
  const [wbStrokeWidth, setWbStrokeWidth] = useState(4);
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
    const canvas = annotationRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx || !canvas) return;
    
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const actualWidth = Math.floor(rect.width * dpr);
    const actualHeight = Math.floor(rect.height * dpr);
    const drawScaleX = actualWidth / FIELD_WIDTH;
    const drawScaleY = actualHeight / FIELD_HEIGHT;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.scale(drawScaleX, drawScaleY);

    const { x, y } = getCoordinates(e);
    
    // Add point and draw smooth curve
    const newPoints = [...wbPoints, { x, y }];
    setWbPoints(newPoints);

    if (newPoints.length < 2) return;

    ctx.strokeStyle = wbTool === 'eraser' ? '#000000' : wbColor;
    const baseWidth = wbTool === 'eraser' ? 30 : wbStrokeWidth;
    ctx.lineWidth = (baseWidth * dpr) / drawScaleX;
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
    const canvas = annotationRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };



  return (
    <div className={styles.canvasWrapper} ref={containerRef}>
      
      {/* HUD Header */}
      <div className={styles.editorHeader} style={{ position: 'absolute', top: '24px', left: '24px', width: 'auto', border: 'none', background: 'transparent', padding: 0 }}>
        <button className={styles.button} style={{ height: '44px', padding: '0 24px', borderRadius: '14px', background: 'rgba(24, 24, 27, 0.9)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.15)', fontSize: '14px', fontWeight: 600, display: 'flex', gap: '8px', alignItems: 'center' }} onClick={onClose}>
          <Icons.ArrowLeft /> Back
        </button>
      </div>

      <div className={styles.canvasContainer} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          className={`${styles.canvas} ${activePathId ? styles.canvasViewOnly : ''}`}
          style={{ 
            backgroundImage: `url(${fieldUrl})`, 
            backgroundSize: '100% 100%',
            aspectRatio: `${FIELD_WIDTH} / ${FIELD_HEIGHT}`, 
            maxWidth: '100%', 
            maxHeight: '100%', 
            width: '1000vw', 
            height: 'auto',
            flexShrink: 0
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        />
        
        <canvas
          ref={annotationRef}
          className={styles.annotationCanvas}
          style={{ 
            pointerEvents: wbTool === 'none' ? 'none' : 'auto', 
            position: 'absolute',
            aspectRatio: `${FIELD_WIDTH} / ${FIELD_HEIGHT}`, 
            maxWidth: '100%', 
            maxHeight: '100%', 
            width: '1000vw', 
            height: 'auto',
            flexShrink: 0
          }}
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
               style={{ background: 'rgba(255,255,255,0.05)', color: 'white', marginRight: '8px', display: 'flex', gap: '8px', alignItems: 'center' }}
               onClick={isEditing ? handleCancelEditing : onClose}
             >
               <Icons.ArrowLeft /> {isEditing ? 'Cancel' : 'Back'}
             </button>
             <div className={styles.divider} />
             
             {isEditing ? (
               <>
                 <button 
                   className={styles.toolButton}
                   style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#4ade80' }}
                   onClick={() => {
                     if (simplifiedPoints && activePathId) {
                       updatePath(activePathId, { points: simplifiedPoints });
                       setIsEditing(false);
                     }
                   }}
                 >
                   <Icons.Check /> Save Edits
                 </button>
                 <button 
                   className={styles.toolButton}
                   style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
                   onClick={handleUndo}
                   disabled={undoStack.length === 0}
                 >
                   <Icons.ArrowLeft /> Undo
                 </button>
                 <button 
                   className={styles.toolButton}
                   style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
                   onClick={handleRedo}
                   disabled={redoStack.length === 0}
                 >
                    Redo <span style={{ transform: 'scaleX(-1)', display: 'inline-block' }}><Icons.ArrowLeft /></span>
                 </button>
                 <div className={styles.divider} />
                 <span style={{ color: '#f59e0b', fontSize: '12px', marginRight: '8px' }}>
                   Editing: drag waypoints to modify path
                 </span>
               </>
             ) : (
               <>
                 <button 
                   className={styles.toolButton}
                   style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
                   onClick={handleStartEditing}
                 >
                   <Icons.Edit /> Edit Path
                 </button>
                 <div className={styles.divider} />
               </>
             )}
             
             <button 
               className={`${styles.toolButton} ${wbTool === 'pencil' ? styles.toolButtonActive : ''}`}
               onClick={() => setWbTool(wbTool === 'pencil' ? 'none' : 'pencil')}
               style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
             >
               <Icons.Pencil /> Draw
             </button>
             <button 
               className={`${styles.toolButton} ${wbTool === 'eraser' ? styles.toolButtonActive : ''}`}
               onClick={() => setWbTool(wbTool === 'eraser' ? 'none' : 'eraser')}
               style={{ display: 'flex', gap: '8px', alignItems: 'center' }}
             >
               <Icons.Eraser /> Eraser
             </button>
             <button className={styles.toolButton} onClick={clearWb} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
               <Icons.Trash /> Clear
             </button>
           </div>
           <div className={styles.divider} />
           <div className={styles.toolbarSection}>
             {WHITEBOARD_COLORS.map(c => (
               <button 
                 key={c}
                 className={styles.colorCircle}
                 style={{ background: c, border: wbColor === c ? '2px solid white' : 'none' }}
                 onClick={() => { setWbColor(c); setWbTool('pencil'); }}
               />
             ))}
             <div style={{ width: '16px' }} />
             <label style={{ color: '#94a3b8', fontSize: '12px' }}>Width:</label>
             <input 
               type="range" 
               min="1" 
               max="20" 
               value={wbStrokeWidth} 
               onChange={e => setWbStrokeWidth(parseInt(e.target.value))} 
               style={{ width: '80px' }}
             />
             <span style={{ color: '#94a3b8', fontSize: '12px', minWidth: '20px' }}>{wbStrokeWidth}px</span>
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
             <h2 className={styles.cardTitle} style={{ fontSize: '1.25rem', marginBottom: '16px' }}>
               {activePathId && isEditing ? 'Edit Route' : 'Save Route'}
             </h2>
             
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
               <button className={styles.buttonCancel} onClick={() => {
                 setShowDialog(false);
                 if (activePathId && isEditing) {
                   handleCancelEditing();
                 }
               }}>Cancel</button>
               <button className={styles.button} onClick={handleSavePath}>Save</button>
             </div>
           </div>
         </div>
       )}
    </div>
  );
}

