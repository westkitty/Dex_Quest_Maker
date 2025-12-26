
import React, { useState } from 'react';
import { RPGEvent, EventCommand, EventPage, ProjectData } from '../../types';
import { TILE_COLORS } from '../../constants';
import { X, Plus, Trash2, MessageSquare, Move, ToggleLeft, Hash, Clock, GitBranch, Image as ImageIcon, Ghost, Settings, Play } from 'lucide-react';

interface EventEditorProps {
  event: RPGEvent;
  project: ProjectData;
  onSave: (updatedEvent: RPGEvent) => void;
  onClose: () => void;
}

const EventEditor: React.FC<EventEditorProps> = ({ event, project, onSave, onClose }) => {
  const [editedEvent, setEditedEvent] = useState<RPGEvent>(JSON.parse(JSON.stringify(event)));
  const [activePageIndex, setActivePageIndex] = useState(0);

  const activePage = editedEvent.pages[activePageIndex];

  const addCommand = (type: EventCommand['type']) => {
    const newPages = JSON.parse(JSON.stringify(editedEvent.pages));
    let newCmd: EventCommand;
    switch (type) {
      case 'ShowText': newCmd = { type: 'ShowText', text: 'Hello world!', actor: 'Actor1' }; break;
      case 'SetSwitch': newCmd = { type: 'SetSwitch', id: 0, value: true }; break;
      case 'TransferPlayer': newCmd = { type: 'TransferPlayer', mapId: project.maps[0].id, x: 0, y: 0 }; break;
      case 'Wait': newCmd = { type: 'Wait', frames: 60 }; break;
      default: return;
    }
    newPages[activePageIndex].commands.push(newCmd);
    setEditedEvent({ ...editedEvent, pages: newPages });
  };

  const removeCommand = (idx: number) => {
    const newPages = JSON.parse(JSON.stringify(editedEvent.pages));
    newPages[activePageIndex].commands.splice(idx, 1);
    setEditedEvent({ ...editedEvent, pages: newPages });
  };

  const updateCommand = (idx: number, updates: Partial<EventCommand>) => {
    const newPages = JSON.parse(JSON.stringify(editedEvent.pages));
    newPages[activePageIndex].commands[idx] = { ...newPages[activePageIndex].commands[idx], ...updates };
    setEditedEvent({ ...editedEvent, pages: newPages });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-8">
      <div className="bg-[#2b2b2e] border border-[#3f3f42] w-full max-w-5xl h-full max-h-[85vh] rounded-md flex flex-col shadow-2xl overflow-hidden text-zinc-300">
        
        {/* MZ Style Page Tabs */}
        <div className="bg-[#1e1e21] border-b border-[#3f3f42] flex items-end px-2 pt-2 overflow-x-auto no-scrollbar">
          {editedEvent.pages.map((_, i) => (
            <button
              key={i}
              onClick={() => setActivePageIndex(i)}
              className={`px-6 py-2 rounded-t text-xs font-bold border-t border-x transition-all relative top-[1px] ${
                activePageIndex === i 
                  ? 'bg-[#2b2b2e] text-orange-400 border-[#3f3f42] z-10' 
                  : 'bg-[#1a1a1c] text-zinc-600 border-transparent hover:text-zinc-400'
              }`}
            >
              Page {i + 1}
            </button>
          ))}
          <button className="px-3 py-2 text-zinc-700 hover:text-orange-500 mb-1"><Plus size={14} /></button>
          <div className="flex-1" />
          <button onClick={onClose} className="p-2 text-zinc-600 hover:text-white mb-1"><X size={18}/></button>
        </div>

        {/* Editor Body Split */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel: Graphic & Conditions */}
          <div className="w-80 border-r border-[#3f3f42] p-4 space-y-6 overflow-y-auto bg-[#262629]">
            {/* Graphic Selection */}
            <section className="space-y-2">
              <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2"><ImageIcon size={12}/> Image</h4>
              <div className="aspect-square bg-black/40 border-2 border-[#3f3f42] rounded flex items-center justify-center cursor-pointer hover:border-zinc-500 transition-colors">
                {activePage.graphic ? (
                  <div className="w-16 h-16 shadow-lg" style={{ backgroundColor: TILE_COLORS[activePage.graphic] }} />
                ) : (
                  <span className="text-[10px] text-zinc-700 italic">No Graphic</span>
                )}
              </div>
            </section>

            {/* Conditions Section */}
            <section className="space-y-4">
              <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2"><Settings size={12}/> Conditions</h4>
              <div className="space-y-3 p-3 bg-black/20 border border-[#3f3f42] rounded-md">
                <ConditionItem label="Switch" active={!!activePage.conditions.switchId}>
                   <select className="bg-[#1a1a1c] border border-[#3f3f42] rounded text-[10px] p-1 w-full">
                    {project.database.switches.map((s, idx) => <option key={idx} value={idx}>{idx+1}: {s || '(None)'}</option>)}
                  </select>
                </ConditionItem>
                <ConditionItem label="Variable" active={!!activePage.conditions.variableId}>
                  <div className="flex gap-1">
                    <select className="bg-[#1a1a1c] border border-[#3f3f42] rounded text-[10px] p-1 flex-1">
                      {project.database.variables.map((v, idx) => <option key={idx} value={idx}>{idx+1}: {v || '(None)'}</option>)}
                    </select>
                    <input type="number" className="bg-[#1a1a1c] border border-[#3f3f42] rounded text-[10px] p-1 w-12" defaultValue={0} />
                  </div>
                </ConditionItem>
              </div>
            </section>

            {/* Trigger Selection */}
            <section className="space-y-2">
              <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest flex items-center gap-2"><Play size={12}/> Trigger</h4>
              <select 
                value={editedEvent.trigger}
                onChange={e => setEditedEvent({...editedEvent, trigger: e.target.value as any})}
                className="w-full bg-[#1a1a1c] border border-[#3f3f42] rounded-md p-2 text-xs focus:ring-1 focus:ring-orange-500 outline-none"
              >
                <option value="Action">Action Button</option>
                <option value="Touch">Player Touch</option>
                <option value="Autorun">Autorun</option>
                <option value="Parallel">Parallel</option>
              </select>
            </section>
          </div>

          {/* Right Panel: Command List (MZ Tree Style) */}
          <div className="flex-1 flex flex-col bg-[#1a1a1c] overflow-hidden relative">
            {/* Quick Command Bar */}
            <div className="p-2 bg-[#2b2b2e] border-b border-[#3f3f42] flex gap-1 z-10 shadow-sm">
              <QuickCommandBtn onClick={() => addCommand('ShowText')} label="Text" color="blue" />
              <QuickCommandBtn onClick={() => addCommand('SetSwitch')} label="Switch" color="emerald" />
              <QuickCommandBtn onClick={() => addCommand('TransferPlayer')} label="Move" color="purple" />
              <QuickCommandBtn onClick={() => addCommand('Wait')} label="Wait" color="zinc" />
            </div>

            {/* The Indented List */}
            <div className="flex-1 overflow-y-auto p-4 scrollbar-thin scrollbar-thumb-[#3f3f42]">
              <div className="border border-[#3f3f42] bg-[#212124] min-h-full rounded-sm font-mono shadow-inner">
                {activePage.commands.map((cmd, i) => (
                  <CommandRow 
                    key={i} 
                    cmd={cmd} 
                    index={i} 
                    onDelete={() => removeCommand(i)}
                    onUpdate={(u) => updateCommand(i, u)}
                  />
                ))}
                {/* End Marker */}
                <div className="px-4 py-1.5 text-[11px] text-zinc-800 border-t border-zinc-900 select-none italic">
                  ◆ End of List
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-[#2b2b2e] border-t border-[#3f3f42] flex justify-end gap-2 px-6">
          <button onClick={onClose} className="px-5 py-2 text-[11px] font-black text-zinc-500 hover:text-white uppercase tracking-tighter">Cancel</button>
          <button 
            onClick={() => onSave(editedEvent)} 
            className="px-10 py-2 bg-orange-600 hover:bg-orange-500 text-white text-[11px] font-black rounded shadow-lg transition-all uppercase tracking-widest active:scale-95"
          >
            Apply Changes
          </button>
        </div>
      </div>
    </div>
  );
};

const ConditionItem: React.FC<{ label: string, active: boolean, children: React.ReactNode }> = ({ label, active, children }) => (
  <div className={`flex flex-col gap-1 ${active ? 'opacity-100' : 'opacity-40'}`}>
    <div className="flex items-center gap-2">
      <input type="checkbox" checked={active} readOnly className="rounded border-[#3f3f42] bg-[#1a1a1c] accent-orange-500" />
      <span className="text-[10px] font-bold text-zinc-400 uppercase">{label}</span>
    </div>
    <div className="pl-6">
      {children}
    </div>
  </div>
);

const QuickCommandBtn: React.FC<{ onClick: () => void, label: string, color: string }> = ({ onClick, label, color }) => {
  const cMap: Record<string, string> = {
    blue: 'border-blue-500/20 text-blue-400 hover:bg-blue-500/10',
    emerald: 'border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/10',
    purple: 'border-purple-500/20 text-purple-400 hover:bg-purple-500/10',
    zinc: 'border-zinc-500/20 text-zinc-400 hover:bg-zinc-500/10'
  };
  return (
    <button 
      onClick={onClick}
      className={`px-3 py-1 border rounded text-[10px] font-black uppercase tracking-tight transition-all active:scale-90 ${cMap[color]}`}
    >
      {label}
    </button>
  );
};

const CommandRow: React.FC<{ cmd: EventCommand, index: number, onDelete: () => void, onUpdate: (u: Partial<EventCommand>) => void }> = ({ cmd, index, onDelete, onUpdate }) => {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <div 
      className="group flex items-start gap-3 px-4 py-2 hover:bg-white/5 border-b border-zinc-900 transition-colors cursor-pointer"
      onDoubleClick={() => setIsEditing(!isEditing)}
    >
      <span className="text-[10px] text-zinc-800 w-5 select-none">{index + 1}</span>
      <div className="flex-1 text-[11px] leading-relaxed">
        <span className="text-orange-500 font-black">◆ {cmd.type}:</span>
        <div className="mt-1 pl-4 space-y-1">
          {cmd.type === 'ShowText' && (
            <>
              <div className="text-zinc-500 flex items-center gap-2">
                <span className="font-bold text-blue-400">@ {cmd.actor || 'NONE'}</span>
                {isEditing ? (
                  <input 
                    className="bg-[#1a1a1c] border border-zinc-700 px-1 rounded" 
                    defaultValue={cmd.actor} 
                    onBlur={(e) => onUpdate({ actor: e.target.value })}
                  />
                ) : null}
              </div>
              <div className="text-zinc-400 italic">
                {isEditing ? (
                  <textarea 
                    className="bg-[#1a1a1c] border border-zinc-700 px-1 rounded w-full"
                    defaultValue={cmd.text}
                    onBlur={(e) => onUpdate({ text: e.target.value })}
                  />
                ) : `"${cmd.text}"`}
              </div>
            </>
          )}
          {cmd.type === 'SetSwitch' && (
            <span className="text-emerald-400 font-bold">Switch [{(cmd.id+1).toString().padStart(4, '0')}] = {cmd.value ? 'ON' : 'OFF'}</span>
          )}
          {cmd.type === 'TransferPlayer' && (
            <span className="text-purple-400 font-bold">Map ID: {cmd.mapId} (X:{cmd.x}, Y:{cmd.y})</span>
          )}
          {cmd.type === 'Wait' && (
            <span className="text-zinc-500 font-bold">{cmd.frames} frames (~{Math.round(cmd.frames/60 * 10)/10}s)</span>
          )}
        </div>
      </div>
      <button onClick={onDelete} className="opacity-0 group-hover:opacity-100 text-zinc-700 hover:text-red-500 transition-opacity">
        <Trash2 size={12}/>
      </button>
    </div>
  );
};

export default EventEditor;
