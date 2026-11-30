import React, { useState, useCallback } from 'react';
import { addEdge } from '@xyflow/react';
import type { Connection } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Cpu, Plus, Layers, Download, Upload } from 'lucide-react';

import type {
  EngineeringNode,
  EngineeringEdge,
} from './types/project';
import type {
  NodeMouseHandler,
  EdgeMouseHandler,
} from '@xyflow/react';
import useProject from './hooks/useProject';
import { Blueprint } from './components/Blueprint';
import { NodeEditor } from './components/NodeEditor';
import { Basket } from './components/Basket';
import { validateProjectFile } from './utils/projectValidation';
import useProjectFiles from './hooks/useProjectFiles';
import useNodeEditor from './hooks/useNodeEditor';

export default function App() {
  const {
    project,
    nodes,
    edges,
    setNodes,
    setEdges,
    onNodesChange,
    onEdgesChange,
    loadProject,
  } = useProject();
  const { saveProject, loadProjectFile } = useProjectFiles();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const {
    selectedNode,
    setEditingSketchId,
    isSketchOpen,
    setIsSketchOpen,
    initialStrokes,
    updateSelectedNodeData,
    handleUpdateCADField,
    handleAddPart,
    handleUpdatePart,
    handleDeletePart,
    saveSketchToNode,
  } = useNodeEditor({ nodes, setNodes, selectedNodeId });

  const onConnect = useCallback((params: Connection) => {
    setEdges((eds) => addEdge(params, eds));
  }, [setEdges]);

  const onNodeClick: NodeMouseHandler<EngineeringNode> = (_, node) => {
    setSelectedNodeId(node.id);
  };

  const onPaneClick = () => {
    setSelectedNodeId(null);
  };

  const onEdgeDoubleClick: EdgeMouseHandler<EngineeringEdge> = (_, edge) => {
    const newLabel = prompt(
      "Enter new connection label (e.g. 'Bolts onto', 'Connects via'):",
      edge.label || ''
    );

    if (newLabel !== null) {
      setEdges(eds =>
        eds.map(ed =>
          ed.id === edge.id
            ? { ...ed, label: newLabel }
            : ed
        )
      );
    }
  };

  const handleCreateNode = () => {
    const newId = `node-${Date.now()}`;
    const newNode: EngineeringNode = {
      id: newId,
      type: 'engineeringNode',
      position: { x: 250 + Math.random() * 100, y: 250 + Math.random() * 100 },
      data: {
        title: 'New Subsystem',
        notes: '',
        cadAsset: {
          calculatedVolumeCM3: 50.0,
          filamentDensity: project.defaults.filamentDensity,
          infillPercent: 20,
          waste: project.defaults.waste,
          pricePerGram: project.defaults.pricePerGram,
        },
        parts: [],
        media: [],
      },
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newId);
  };

  const handleLoadExample = async () => {
    try {
      const manifestResponse = await fetch('/examples/manifest.json');
      if (!manifestResponse.ok) throw new Error('Could not load example manifest.');
      const manifest = await manifestResponse.json();
      const firstExample = manifest.projects?.[0];
      if (!firstExample?.project) throw new Error('No example projects are listed in the manifest.');
      const projectResponse = await fetch(firstExample.project);
      if (!projectResponse.ok) throw new Error('Could not load the example project file.');
      const exampleProject: unknown = await projectResponse.json();
      const result = validateProjectFile(exampleProject);
      if (!result.success) {
        console.error('Invalid example project:', result.error.issues);
        throw new Error('The example project contains invalid data.');
      }
      loadProject(result.data);
      setSelectedNodeId(null);
    } catch (err) {
      console.error('Example project load failed:', err);
      alert(err instanceof Error ? err.message : 'Could not load example project.');
    }
  };

  const handleSaveProject = () => {
    saveProject(project, nodes, edges);
  };

  const handleLoadProject = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];

    if (!file) return;

    loadProjectFile(file, (loadedProject) => {
      loadProject(loadedProject);
      setSelectedNodeId(null);
    });

    e.target.value = '';
  };

  return (
    <div className="flex flex-row w-full h-full bg-zinc-950 text-zinc-100 overflow-hidden font-sans relative">

      {/* blueprint */}
      <Blueprint
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        onEdgeDoubleClick={onEdgeDoubleClick}
      />

      {/* sidebar */}
      <div className="w-96 shrink-0 h-full bg-zinc-900 border-l border-zinc-800 flex flex-col z-20 shadow-2xl">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-cyan-400 shrink-0" />
            <h2 className="font-bold text-sm tracking-wide truncate max-w-[160px]">{project.projectName}</h2>
          </div>
          <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-400">
            {selectedNodeId ? 'Editor' : 'Basket'}
          </span>
        </div>

        {/* basket or editor */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
          {!selectedNodeId || !selectedNode ? (
            <Basket
              nodes={nodes}
              onSelectNode={setSelectedNodeId}
            />
          ) : (
            <NodeEditor
              selectedNode={selectedNode}
              updateSelectedNodeData={updateSelectedNodeData}
              handleUpdateCADField={handleUpdateCADField}
              handleAddPart={handleAddPart}
              handleUpdatePart={handleUpdatePart}
              handleDeletePart={handleDeletePart}
              setEditingSketchId={setEditingSketchId}
              isSketchOpen={isSketchOpen}
              setIsSketchOpen={setIsSketchOpen}
              initialStrokes={initialStrokes}
              saveSketchToNode={saveSketchToNode}
            />
          )}
        </div>

        {/* footer */}
        <div className="p-3 border-t border-zinc-800 flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={handleLoadExample}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer border border-zinc-700"
            >
              <Layers className="w-3.5 h-3.5" /> Example
            </button>
            <button
              onClick={handleSaveProject}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer border border-zinc-700"
            >
              <Download className="w-3.5 h-3.5" /> Save JSON
            </button>
            <label className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition-colors cursor-pointer border border-zinc-700">
              <Upload className="w-3.5 h-3.5" /> Load JSON
              <input type="file" accept=".json" onChange={handleLoadProject} className="hidden" />
            </label>
          </div>
          <button
            onClick={handleCreateNode}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Node to Blueprint
          </button>
        </div>
      </div>
    </div>
  );
}