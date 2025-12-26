
import React, { useState, useEffect, useCallback } from 'react';
import { ProjectData, GameState } from './types';
import { INITIAL_PROJECT } from './data/demoProject';
import EditorRoot from './components/Editor/EditorRoot';
import RuntimeRoot from './components/Runtime/RuntimeRoot';
import { Layout, Play, Save, FolderOpen, Settings, ChevronRight, MessageSquare, Map as MapIcon, Database } from 'lucide-react';

const App: React.FC = () => {
  const [project, setProject] = useState<ProjectData>(() => {
    const saved = localStorage.getItem('gemini_rpg_project');
    return saved ? JSON.parse(saved) : INITIAL_PROJECT;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeView, setActiveView] = useState<'editor' | 'db'>('editor');

  const handleSave = useCallback(() => {
    localStorage.setItem('gemini_rpg_project', JSON.stringify(project));
    alert('Project saved to local storage!');
  }, [project]);

  const handleUpdateProject = (newProject: ProjectData) => {
    setProject(newProject);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100 select-none">
      {/* Global Toolbar */}
      <header className="h-12 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between px-4 z-50">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 font-bold text-orange-500">
            <Layout size={20} />
            <span className="tracking-tight text-sm uppercase">Gemini Studio</span>
          </div>
          <nav className="flex items-center gap-1">
            <ToolbarButton 
              active={activeView === 'editor'} 
              onClick={() => { setActiveView('editor'); setIsPlaying(false); }}
              icon={<MapIcon size={16} />} 
              label="Map Editor" 
            />
            <ToolbarButton 
              active={activeView === 'db'} 
              onClick={() => { setActiveView('db'); setIsPlaying(false); }}
              icon={<Database size={16} />} 
              label="Database" 
            />
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-medium transition-colors"
          >
            <Save size={14} />
            Save
          </button>
          <div className="w-[1px] h-4 bg-zinc-700 mx-1" />
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className={`flex items-center gap-2 px-4 py-1.5 rounded text-xs font-bold transition-all ${
              isPlaying 
                ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-900/20' 
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-900/20'
            }`}
          >
            <Play size={14} fill="currentColor" />
            {isPlaying ? 'Stop' : 'Playtest'}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        {isPlaying ? (
          <RuntimeRoot project={project} onExit={() => setIsPlaying(false)} />
        ) : (
          <div className="h-full">
            {activeView === 'editor' && <EditorRoot project={project} onUpdateProject={handleUpdateProject} />}
            {activeView === 'db' && <DatabaseView project={project} onUpdateProject={handleUpdateProject} />}
          </div>
        )}
      </main>
      
      {/* Status Bar */}
      <footer className="h-6 border-t border-zinc-800 bg-zinc-900 flex items-center justify-between px-3 text-[10px] text-zinc-500 font-mono">
        <div>{project.name} (v{project.version})</div>
        <div className="flex gap-4">
          <span>{isPlaying ? 'RUNTIME ACTIVE' : 'EDITOR READY'}</span>
          <span>FPS: 60</span>
        </div>
      </footer>
    </div>
  );
};

const ToolbarButton: React.FC<{ active: boolean, onClick: () => void, icon: React.ReactNode, label: string }> = ({ active, onClick, icon, label }) => (
  <button 
    onClick={onClick}
    className={`flex items-center gap-2 px-3 py-1 rounded transition-all text-xs font-medium ${
      active ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-500 hover:text-zinc-300'
    }`}
  >
    {icon}
    {label}
  </button>
);

const DatabaseView: React.FC<{ project: ProjectData, onUpdateProject: (p: ProjectData) => void }> = ({ project, onUpdateProject }) => {
  return (
    <div className="h-full flex p-6 bg-zinc-950 overflow-auto">
      <div className="max-w-4xl w-full mx-auto space-y-8">
        <section>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Settings size={20}/> Project Configuration</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs text-zinc-500 block">Project Name</label>
              <input 
                value={project.name} 
                onChange={(e) => onUpdateProject({...project, name: e.target.value})}
                className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-sm focus:outline-none focus:border-orange-500" 
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs text-zinc-500 block">Version</label>
              <input 
                value={project.version} 
                readOnly
                className="w-full bg-zinc-900 border border-zinc-800 rounded p-2 text-sm opacity-50 cursor-not-allowed" 
              />
            </div>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2"><Database size={20}/> Global Variables & Switches</h2>
          <p className="text-xs text-zinc-400 mb-4">Manage the shared state accessible by all map events.</p>
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h3 className="text-sm font-semibold mb-2 text-zinc-300">Switches (Booleans)</h3>
              <div className="bg-zinc-900 border border-zinc-800 rounded h-64 overflow-y-auto">
                {project.database.switches.map((s, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 border-b border-zinc-800/50 hover:bg-zinc-800/50 group">
                    <span className="text-[10px] font-mono text-zinc-600 w-6">{i+1}</span>
                    <input 
                      value={s}
                      placeholder="(Unused)"
                      onChange={(e) => {
                        const newSwitches = [...project.database.switches];
                        newSwitches[i] = e.target.value;
                        onUpdateProject({...project, database: {...project.database, switches: newSwitches}});
                      }}
                      className="bg-transparent text-sm w-full focus:outline-none group-hover:text-zinc-100"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold mb-2 text-zinc-300">Variables (Numbers)</h3>
              <div className="bg-zinc-900 border border-zinc-800 rounded h-64 overflow-y-auto">
                {project.database.variables.map((v, i) => (
                  <div key={i} className="flex items-center gap-3 p-2 border-b border-zinc-800/50 hover:bg-zinc-800/50 group">
                    <span className="text-[10px] font-mono text-zinc-600 w-6">{i+1}</span>
                    <input 
                      value={v}
                      placeholder="(Unused)"
                      onChange={(e) => {
                        const newVars = [...project.database.variables];
                        newVars[i] = e.target.value;
                        onUpdateProject({...project, database: {...project.database, variables: newVars}});
                      }}
                      className="bg-transparent text-sm w-full focus:outline-none group-hover:text-zinc-100"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default App;
