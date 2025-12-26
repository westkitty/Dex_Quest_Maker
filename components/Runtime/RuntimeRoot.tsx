
import React, { useState, useEffect, useRef } from 'react';
import { ProjectData, GameState, MapData, RPGEvent, EventCommand, PASS_DOWN, PASS_LEFT, PASS_RIGHT, PASS_UP } from '../../types';
import { TILE_SIZE, TILE_COLORS, UI_COLORS } from '../../constants';

interface RuntimeRootProps {
  project: ProjectData;
  onExit: () => void;
}

const RuntimeRoot: React.FC<RuntimeRootProps> = ({ project, onExit }) => {
  const [gameState, setGameState] = useState<GameState>({
    currentMapId: project.database.startingMapId,
    playerX: project.database.startingX,
    playerY: project.database.startingY,
    playerDir: 'down',
    switches: Array(50).fill(false),
    variables: Array(50).fill(0),
    inventory: []
  });

  const [dialogue, setDialogue] = useState<Extract<EventCommand, { type: 'ShowText' }> | null>(null);
  const [displayedText, setDisplayedText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [flash, setFlash] = useState<{ color: string, opacity: number } | null>(null);
  const [screenTone, setScreenTone] = useState<string>('rgba(0,0,0,0)');

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const currentMap = project.maps.find(m => m.id === gameState.currentMapId)!;
  const interpreterRef = useRef<boolean>(false);

  const [drawX, setDrawX] = useState(project.database.startingX);
  const [drawY, setDrawY] = useState(project.database.startingY);

  // Pixel Interpolation
  useEffect(() => {
    let frameId: number;
    const update = () => {
      setDrawX(prev => prev + (gameState.playerX - prev) * 0.15);
      setDrawY(prev => prev + (gameState.playerY - prev) * 0.15);
      frameId = requestAnimationFrame(update);
    };
    frameId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameId);
  }, [gameState.playerX, gameState.playerY]);

  // Typewriter
  useEffect(() => {
    if (dialogue && displayedText.length < dialogue.text.length) {
      setIsTyping(true);
      const timeout = setTimeout(() => {
        setDisplayedText(dialogue.text.substring(0, displayedText.length + 1));
      }, UI_COLORS.textTypingSpeed);
      return () => clearTimeout(timeout);
    } else {
      setIsTyping(false);
    }
  }, [dialogue, displayedText]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isConfirm = e.key === ' ' || e.key === 'Enter' || e.key === 'z';
      if (dialogue) {
        if (isConfirm) {
          if (isTyping) setDisplayedText(dialogue.text);
          else { setDialogue(null); setDisplayedText(""); }
        }
        return;
      }

      if (interpreterRef.current) return;

      let nextX = gameState.playerX;
      let nextY = gameState.playerY;
      let dir = gameState.playerDir;

      switch(e.key) {
        case 'ArrowUp': nextY--; dir = 'up'; break;
        case 'ArrowDown': nextY++; dir = 'down'; break;
        case 'ArrowLeft': nextX--; dir = 'left'; break;
        case 'ArrowRight': nextX++; dir = 'right'; break;
        case 'Escape': onExit(); return;
        case 'z': case ' ': case 'Enter':
          handleInteract();
          return;
        default: return;
      }

      setGameState(prev => ({ ...prev, playerDir: dir }));

      if (nextX >= 0 && nextX < currentMap.width && nextY >= 0 && nextY < currentMap.height) {
        // Directional Passability Check
        const currentTileBits = currentMap.collision[gameState.playerY][gameState.playerX];
        const targetTileBits = currentMap.collision[nextY][nextX];
        
        let canExit = true;
        let canEnter = true;

        // Check if we can exit current tile in the direction we are going
        if (dir === 'up' && (currentTileBits & PASS_UP)) canExit = false;
        if (dir === 'down' && (currentTileBits & PASS_DOWN)) canExit = false;
        if (dir === 'left' && (currentTileBits & PASS_LEFT)) canExit = false;
        if (dir === 'right' && (currentTileBits & PASS_RIGHT)) canExit = false;

        // Check if we can enter target tile from the direction we are coming from
        if (dir === 'up' && (targetTileBits & PASS_DOWN)) canEnter = false;
        if (dir === 'down' && (targetTileBits & PASS_UP)) canEnter = false;
        if (dir === 'left' && (targetTileBits & PASS_RIGHT)) canEnter = false;
        if (dir === 'right' && (targetTileBits & PASS_LEFT)) canEnter = false;

        if (canExit && canEnter) {
          const blockingEvent = currentMap.events.find(evt => evt.x === nextX && evt.y === nextY);
          if (!blockingEvent) {
             setGameState(prev => ({ ...prev, playerX: nextX, playerY: nextY }));
             const touchEvent = currentMap.events.find(e => e.x === nextX && e.y === nextY && e.trigger === 'Touch');
             if (touchEvent) executeEvent(touchEvent);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, currentMap, dialogue, isTyping]);

  const handleInteract = () => {
    let checkX = gameState.playerX;
    let checkY = gameState.playerY;
    if (gameState.playerDir === 'up') checkY--;
    if (gameState.playerDir === 'down') checkY++;
    if (gameState.playerDir === 'left') checkX--;
    if (gameState.playerDir === 'right') checkX++;
    const event = currentMap.events.find(e => e.x === checkX && e.y === checkY && e.trigger === 'Action');
    if (event) executeEvent(event);
  };

  const executeEvent = async (event: RPGEvent) => {
    if (interpreterRef.current) return;
    interpreterRef.current = true;
    const activePage = [...event.pages].reverse().find(p => !p.conditions.switchId || gameState.switches[p.conditions.switchId]) || event.pages[0];
    for (const cmd of activePage.commands) await processCommand(cmd);
    interpreterRef.current = false;
  };

  const processCommand = (cmd: EventCommand): Promise<void> => {
    return new Promise((resolve) => {
      switch (cmd.type) {
        case 'ShowText':
          setDialogue(cmd);
          const check = setInterval(() => {
             setDialogue(curr => { if (curr === null) { clearInterval(check); resolve(); } return curr; });
          }, 30);
          break;
        case 'FlashScreen':
          setFlash({ color: cmd.color, opacity: 0.5 });
          setTimeout(() => { setFlash(null); resolve(); }, cmd.duration * 16.6);
          break;
        case 'SetScreenTone':
          setScreenTone(cmd.tone);
          setTimeout(resolve, cmd.duration * 16.6);
          break;
        case 'TransferPlayer':
          setGameState(p => ({ ...p, currentMapId: cmd.mapId, playerX: cmd.x, playerY: cmd.y }));
          setDrawX(cmd.x); setDrawY(cmd.y);
          resolve();
          break;
        case 'Wait':
          setTimeout(resolve, (cmd.frames / 60) * 1000);
          break;
        default: resolve();
      }
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cameraX = Math.round(drawX * TILE_SIZE - (canvas.width / 2) + (TILE_SIZE / 2));
      const cameraY = Math.round(drawY * TILE_SIZE - (canvas.height / 2) + (TILE_SIZE / 2));
      
      ctx.save();
      ctx.translate(-cameraX, -cameraY);

      [0, 1].forEach(l => {
        currentMap.layers[l].forEach((row, y) => {
          row.forEach((tile, x) => {
            if (tile === 0) return;
            ctx.fillStyle = TILE_COLORS[tile];
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          });
        });
      });

      // Stable Y-Depth Sorting
      const actors = [
        { type: 'player', x: drawX, y: drawY, color: '#fff', sortY: drawY },
        ...currentMap.events
          .filter(e => {
            const page = [...e.pages].reverse().find(p => !p.conditions.switchId || gameState.switches[p.conditions.switchId]) || e.pages[0];
            return page && page.graphic !== null;
          })
          .map(e => ({ type: 'event', x: e.x, y: e.y, color: TILE_COLORS[e.pages[0].graphic!], sortY: e.y }))
      ].sort((a, b) => a.sortY - b.sortY);

      actors.forEach(a => {
        ctx.fillStyle = a.color;
        ctx.fillRect(a.x * TILE_SIZE + 2, a.y * TILE_SIZE + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      });

      [2].forEach(l => {
        currentMap.layers[l].forEach((row, y) => {
          row.forEach((tile, x) => {
            if (tile === 0) return;
            ctx.fillStyle = TILE_COLORS[tile];
            ctx.fillRect(x * TILE_SIZE, y * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          });
        });
      });

      ctx.restore();

      // Screen Tone & Flash
      if (screenTone) {
        ctx.fillStyle = screenTone;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      if (flash) {
        ctx.fillStyle = flash.color;
        ctx.globalAlpha = flash.opacity;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalAlpha = 1.0;
      }

      requestAnimationFrame(render);
    };

    const animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [currentMap, gameState, drawX, drawY, flash, screenTone]);

  return (
    <div className="h-full w-full flex items-center justify-center bg-zinc-950 overflow-hidden relative">
      <div className="relative shadow-2xl border-4 border-zinc-900 bg-black rounded overflow-hidden" style={{ width: 800, height: 600 }}>
        <canvas ref={canvasRef} width={800} height={600} />
        
        {dialogue && (
          <div className="absolute inset-x-0 bottom-0 p-4 z-50 pointer-events-none">
            {dialogue.actor && (
              <div className="mb-[-12px] ml-6 relative z-10">
                <span className="inline-block px-5 py-1.5 rounded-t-md text-sm font-black uppercase tracking-widest text-white shadow-xl border-x-2 border-t-2"
                  style={{ backgroundColor: UI_COLORS.windowAccent, borderColor: UI_COLORS.windowBorder }}>
                  {dialogue.actor}
                </span>
              </div>
            )}
            <div className="relative p-7 rounded-lg border-2 shadow-2xl overflow-hidden min-h-[160px] flex gap-6 pointer-events-auto" 
              style={{ backgroundColor: UI_COLORS.windowBackground, borderColor: UI_COLORS.windowBorder, backdropFilter: 'blur(10px)' }}>
              <div className="flex-1 text-zinc-100 text-2xl font-medium leading-[1.6] whitespace-pre-wrap drop-shadow-md">
                {displayedText}
              </div>
              {!isTyping && (
                <div className="absolute bottom-4 right-6 animate-bounce">
                  <div className="w-5 h-5 bg-white/90 rounded-sm rotate-45 border border-black/20 shadow-white/20 shadow-lg" />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RuntimeRoot;
