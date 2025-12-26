
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ProjectData, MapData, EditorMode, LayerType, TileID, RPGEvent, UndoAction, PASS_UP, PASS_DOWN, PASS_LEFT, PASS_RIGHT } from '../../types';
import { TILE_SIZE, TILE_COLORS, UI_COLORS } from '../../constants';
import EventEditor from './EventEditor';
import { 
  Paintbrush, Square, Ghost, Plus, Map as MapIcon, 
  Undo, Redo, Save, FilePlus, Play, Maximize2, Folder, Type, Eraser, MousePointer
} from 'lucide-react';

interface EditorRootProps {
  project: ProjectData;
  onUpdateProject: (p: ProjectData) => void;
}

const EditorRoot: React.FC<EditorRootProps> = ({ project, onUpdateProject }) => {
  const [activeMapId, setActiveMapId] = useState(project.maps[0].id);
  const [mode, setMode] = useState<EditorMode>(EditorMode.Map);
  const [activeLayer, setActiveLayer] = useState<LayerType>(LayerType.Ground);
  const [selectedTile, setSelectedTile] = useState<TileID>(1);
  const [zoom, setZoom] = useState(1);
  const [hoverTile, setHoverTile] = useState<{ x: number, y: number } | null>(null);
  const [editingEvent, setEditingEvent] = useState<RPGEvent | null>(null);
  const [showCollision, setShowCollision] = useState(false);
  const [history, setHistory] = useState<UndoAction[]>([]);
  const [redoStack, setRedoStack] = useState<UndoAction[]>([]);

  const activeMap = project.maps.find(m => m.id === activeMapId)!;
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a0c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    [LayerType.Ground, LayerType.Upper, LayerType.Top].forEach((layerIdx) => {
      activeMap.layers[layerIdx]?.forEach((row, y) => {
        row.forEach((tileId, x) => {
          if (tileId === 0) return;
          ctx.fillStyle = TILE_COLORS[tileId] || '#333';
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        });
      });
    });

    if (showCollision) {
      activeMap.collision.forEach((row, y) => {
        row.forEach((bits, x) => {
          if (bits === 0) return;
          ctx.fillStyle = UI_COLORS.collisionOverlay;
          ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          
          // Draw little arrows for directional block
          ctx.fillStyle = '#fff';
          const cx = x * TILE_SIZE + 16; const cy = y * TILE_SIZE + 16;
          if (bits & PASS_UP) ctx.fillRect(cx-2, y * TILE_SIZE, 4, 6);
          if (bits & PASS_DOWN) ctx.fillRect(cx-2, (y+1) * TILE_SIZE - 6, 4, 6);
          if (bits & PASS_LEFT) ctx.fillRect(x * TILE_SIZE, cy-2, 6, 4);
          if (bits & PASS_RIGHT) ctx.fillRect((x+1) * TILE_SIZE - 6, cy-2, 6, 4);
        });
      });
    }

    activeMap.events.forEach(evt => {
      const page = evt.pages[0];
      if (page?.graphic) {
        ctx.fillStyle = TILE_COLORS[page.graphic];
        ctx.fillRect(evt.x * TILE_SIZE + 4, evt.y * TILE_SIZE + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      }
      if (mode === EditorMode.Event) {
        ctx.strokeStyle = UI_COLORS.windowAccent;
        ctx.lineWidth = 2;
        ctx.strokeRect(evt.x * TILE_SIZE + 1, evt.y * TILE_SIZE + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      }
    });

    if (hoverTile) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(hoverTile.x * TILE_SIZE, hoverTile.y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    }
  }, [activeMap, mode, zoom, hoverTile, showCollision]);

  const pushUndo = (action: UndoAction) => {
    setHistory(h => [action, ...h].slice(0, 50));
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const action = history[0];
    const newMaps = [...project.maps];
    const mapIdx = newMaps.findIndex(m => m.id === action.mapId);
    const newLayers = JSON.parse(JSON.stringify(newMaps[mapIdx].layers));
    newLayers[action.layer][action.y][action.x] = action.oldTile;
    newMaps[mapIdx].layers = newLayers;
    onUpdateProject({ ...project, maps: newMaps });
    setHistory(h => h.slice(1));
    setRedoStack(r => [action, ...r]);
  };

  const handleCanvasInteraction = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / (TILE_SIZE * zoom));
    const y = Math.floor((e.clientY - rect.top) / (TILE_SIZE * zoom));
    if (x < 0 || x >= activeMap.width || y < 0 || y >= activeMap.height) return;

    if (mode === EditorMode.Map) {
      const oldTile = activeMap.layers[activeLayer][y][x];
      if (oldTile === selectedTile) return;
      
      const newMaps = [...project.maps];
      const mapIdx = newMaps.findIndex(m => m.id === activeMapId);
      const newLayers = JSON.parse(JSON.stringify(activeMap.layers));
      newLayers[activeLayer][y][x] = selectedTile;
      newMaps[mapIdx] = { ...activeMap, layers: newLayers };
      
      pushUndo({ type: 'paint', mapId: activeMapId, layer: activeLayer, x, y, oldTile, newTile: selectedTile });
      onUpdateProject({ ...project, maps: newMaps });
    } else if (mode === EditorMode.Event) {
       const existingEvt = activeMap.events.find(e => e.x === x && e.y === y);
       if (existingEvt) setEditingEvent(existingEvt);
       else {
         const newEvt: RPGEvent = {
           id: `evt_${Date.now()}`, name: `EV${activeMap.events.length + 1}`,
           x, y, trigger: 'Action', pages: [{ graphic: 15, commands: [], conditions: {} }]
         };
         const newMaps = [...project.maps];
         const mapIdx = newMaps.findIndex(m => m.id === activeMapId);
         newMaps[mapIdx].events = [...newMaps[mapIdx].events, newEvt];
         onUpdateProject({ ...project, maps: newMaps });
       }
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#1a1a1c] overflow-hidden text-zinc-300">
      <div className="h-10 bg-[#2b2b2e] border-b border-[#3f3f42] flex items-center px-1 gap-1 z-40 shadow-md">
        <ToolbarButton icon={<FilePlus size={16}/>} title="New Map" />
        <ToolbarButton icon={<Save size={16}/>} title="Save Project" />
        <div className="w-[1px] h-4 bg-zinc-700 mx-1" />
        <ToolbarButton icon={<Undo size={16}/>} title="Undo" onClick={handleUndo} />
        <ToolbarButton icon={<Redo size={16}/>} title="Redo" />
        <div className="w-[1px] h-4 bg-zinc-700 mx-1" />
        <ToolbarButton active={mode === EditorMode.Map} icon={<Paintbrush size={16}/>} title="Map Mode" onClick={() => setMode(EditorMode.Map)} />
        <ToolbarButton active={mode === EditorMode.Event} icon={<Ghost size={16}/>} title="Event Mode" onClick={() => setMode(EditorMode.Event)} />
        <div className="w-[1px] h-4 bg-zinc-700 mx-1" />
        <ToolbarButton active={showCollision} icon={<Square size={16}/>} title="Toggle Collision Overlay" onClick={() => setShowCollision(!showCollision)} />
        <div className="flex-1" />
        <ToolbarButton icon={<Play size={16} className="text-emerald-500" fill="currentColor"/>} title="Playtest" />
      </div>

      <div className="flex flex-1 overflow-hidden">
        <aside className="w-[280px] border-r border-[#3f3f42] bg-[#212124] flex flex-col shrink-0">
          <div className="flex-1 overflow-y-auto p-1.5 grid grid-cols-8 gap-0.5 bg-[#141416]">
            {Object.entries(TILE_COLORS).map(([id, color]) => (
              <button key={id} onClick={() => setSelectedTile(parseInt(id))}
                className={`aspect-square border transition-all ${selectedTile === parseInt(id) ? 'border-white z-10 scale-110 shadow-lg' : 'border-transparent hover:border-zinc-700'}`}
                style={{ backgroundColor: color }} />
            ))}
          </div>
          <div className="h-[300px] flex flex-col border-t border-[#3f3f42] bg-[#1a1a1c]">
            <div className="p-2.5 bg-[#2b2b2e]/50 border-b border-[#3f3f42] flex items-center gap-2 text-[10px] text-zinc-500 font-black uppercase tracking-widest">
              <Folder size={12} className="text-orange-500" /> {project.name}
            </div>
            <div className="flex-1 overflow-y-auto">
              {project.maps.map(m => (
                <button key={m.id} onClick={() => setActiveMapId(m.id)}
                  className={`w-full text-left px-5 py-2 text-xs flex items-center gap-2.5 transition-all ${activeMapId === m.id ? 'bg-[#3f3f42] text-white font-bold' : 'text-zinc-500 hover:bg-[#2b2b2e]'}`}>
                  <MapIcon size={12} className={activeMapId === m.id ? 'text-orange-400' : 'text-zinc-600'} /> {m.name}
                </button>
              ))}
            </div>
          </div>
        </aside>

        <main className="flex-1 bg-[#121214] overflow-auto flex items-center justify-center p-12 relative">
          <div className="relative bg-black shadow-2xl border border-zinc-900" style={{ width: activeMap.width * TILE_SIZE, height: activeMap.height * TILE_SIZE, transform: `scale(${zoom})` }}>
            <canvas ref={canvasRef} width={activeMap.width * TILE_SIZE} height={activeMap.height * TILE_SIZE} 
              onMouseDown={handleCanvasInteraction}
              onMouseMove={e => {
                const rect = canvasRef.current!.getBoundingClientRect();
                setHoverTile({ x: Math.floor((e.clientX - rect.left)/(TILE_SIZE*zoom)), y: Math.floor((e.clientY - rect.top)/(TILE_SIZE*zoom)) });
                if (e.buttons === 1) handleCanvasInteraction(e);
              }}
              onMouseLeave={() => setHoverTile(null)}
              className="cursor-crosshair" />
          </div>
        </main>
      </div>

      <footer className="h-7 bg-[#2b2b2e] border-t border-[#3f3f42] flex items-center px-5 justify-between text-[11px] text-zinc-500 font-mono">
        <div className="flex items-center gap-6">
          <span>{activeMap.name} ({activeMap.width}x{activeMap.height})</span>
          <span>Layer: {LayerType[activeLayer]}</span>
        </div>
        <div>
          <span>{hoverTile ? `${hoverTile.x.toString().padStart(3, '0')}:${hoverTile.y.toString().padStart(3, '0')}` : '---:---'}</span>
        </div>
      </footer>

      {editingEvent && (
        <EventEditor event={editingEvent} project={project} onSave={(e) => {
          const newMaps = [...project.maps];
          const mapIdx = newMaps.findIndex(m => m.id === activeMapId);
          newMaps[mapIdx].events = newMaps[mapIdx].events.map(ev => ev.id === e.id ? e : ev);
          onUpdateProject({ ...project, maps: newMaps });
          setEditingEvent(null);
        }} onClose={() => setEditingEvent(null)} />
      )}
    </div>
  );
};

const ToolbarButton: React.FC<{ active?: boolean, icon?: React.ReactNode, title: string, onClick?: () => void }> = ({ active, icon, title, onClick }) => (
  <button onClick={onClick} title={title} className={`w-7 h-7 flex items-center justify-center rounded transition-all border ${active ? 'bg-[#4f4f54] text-white border-[#6f6f74]' : 'text-zinc-500 border-transparent hover:bg-[#3f3f42] hover:text-zinc-200'}`}>
    {icon}
  </button>
);

export default EditorRoot;
