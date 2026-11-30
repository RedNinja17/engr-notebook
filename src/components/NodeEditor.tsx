import type {
    EngineeringNode,
    EngineeringNodeData,
    Part,
    SketchStroke,
} from '../types/project';

import { Layers, Sliders, Plus, Trash2, Edit3 } from 'lucide-react';
import { CADViewer } from './CADViewer';
import { getPrintCost } from '../utils/projectCost';
import { Sketchpad } from './Sketchpad';

interface NodeEditorProps {
    selectedNode: EngineeringNode;

    updateSelectedNodeData: (updates: Partial<EngineeringNodeData>) => void;

    handleUpdateCADField: (field: string, value: number) => void;

    handleAddPart: () => void;
    handleUpdatePart: (partId: string, field: keyof Part, value: string | number) => void;
    handleDeletePart: (partId: string) => void;

    setEditingSketchId: (id: string | null) => void;

    isSketchOpen: boolean;
    setIsSketchOpen: (open: boolean) => void;

    initialStrokes: SketchStroke[];
    saveSketchToNode: (strokes: SketchStroke[]) => void;
}

export function NodeEditor({
    selectedNode,
    updateSelectedNodeData,
    handleUpdateCADField,
    handleAddPart,
    handleUpdatePart,
    handleDeletePart,
    setEditingSketchId,
    isSketchOpen,
    setIsSketchOpen,
    initialStrokes,
    saveSketchToNode,
}: NodeEditorProps) {
    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4" /> Node Properties
                </h3>
                <span className="text-[10px] font-mono text-zinc-500">{selectedNode.id}</span>
            </div>

            <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Node Title</label>
                <input
                    type="text"
                    value={selectedNode.data.title}
                    onChange={(e) => updateSelectedNodeData({ title: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-cyan-400"
                />
            </div>

            <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">Engineering Notes</label>
                <textarea
                    rows={3}
                    value={selectedNode.data.notes}
                    onChange={(e) => updateSelectedNodeData({ notes: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-cyan-400 resize-none"
                />
            </div>

            {/* CAD Asset Section */}
            <div className="p-3 rounded bg-zinc-950 border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-zinc-300">
                    <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-cyan-400" /> CAD File & Print Cost</span>
                    <span className="font-mono text-cyan-400 font-bold">${getPrintCost(selectedNode.data.cadAsset).toFixed(2)}</span>
                </div>

                {/* --- PASSING NODE ID TO CACHE CAD FILES LOCALLY --- */}
                <CADViewer
                    nodeId={selectedNode.id}
                />

                <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div>
                        <span className="text-zinc-500 block mb-0.5">Volume (cm³)</span>
                        <input
                            type="number"
                            value={selectedNode.data.cadAsset?.calculatedVolumeCM3 || 0}
                            onChange={(e) => handleUpdateCADField('calculatedVolumeCM3', parseFloat(e.target.value) || 0)}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 font-mono text-zinc-200 focus:outline-none focus:border-cyan-400"
                        />
                    </div>
                    <div>
                        <span className="text-zinc-500 block mb-0.5">Infill (%)</span>
                        <input
                            type="number"
                            value={selectedNode.data.cadAsset?.infillPercent || 20}
                            onChange={(e) => handleUpdateCADField('infillPercent', parseFloat(e.target.value) || 0)}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 font-mono text-zinc-200 focus:outline-none focus:border-cyan-400"
                        />
                    </div>
                </div>
            </div>

            {/* Quick Sketch Tool Trigger */}
            <div className="pt-2">
                <button
                    onClick={() => {
                        setEditingSketchId(null);
                        setIsSketchOpen(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-cyan-300 font-medium transition-colors cursor-pointer border border-zinc-700"
                >
                    <Edit3 className="w-4 h-4" /> Open Quick Sketchpad ({selectedNode.data.media?.length || 0})
                </button>
                {selectedNode.data.media
                    .filter(media => media.type === 'sketch')
                    .map(sketch => (
                        <button
                            key={sketch.id}
                            onClick={() => {
                                setEditingSketchId(sketch.id);
                                setIsSketchOpen(true);
                            }}
                        >
                            {sketch.caption || 'Untitled Sketch'}
                        </button>
                    ))}
            </div>

            {/* Node Parts / Components Section */}
            <div className="space-y-3 pt-2 border-t border-zinc-800">
                <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-zinc-300">Purchased Parts / BOM</label>
                    <button
                        onClick={handleAddPart}
                        className="text-[11px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 bg-cyan-950/40 border border-cyan-800/50 px-2 py-1 rounded transition-colors cursor-pointer"
                    >
                        <Plus className="w-3 h-3" /> Add Part
                    </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {(selectedNode.data.parts || []).map((part) => (
                        <div key={part.id} className="p-2.5 rounded bg-zinc-950 border border-zinc-800 space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <input
                                    type="text"
                                    value={part.name}
                                    onChange={(e) => handleUpdatePart(part.id, 'name', e.target.value)}
                                    placeholder="Part name"
                                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-cyan-400"
                                />
                                <button
                                    onClick={() => handleDeletePart(part.id)}
                                    className="text-zinc-500 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                                >
                                    <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <span className="text-[10px] text-zinc-500 block mb-0.5">Unit Price ($)</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={part.unitPrice}
                                        onChange={(e) => handleUpdatePart(part.id, 'unitPrice', parseFloat(e.target.value) || 0)}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs font-mono text-cyan-400 focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                                <div>
                                    <span className="text-[10px] text-zinc-500 block mb-0.5">Quantity</span>
                                    <input
                                        type="number"
                                        value={part.quantity}
                                        onChange={(e) => handleUpdatePart(part.id, 'quantity', parseInt(e.target.value, 10) || 1)}
                                        className="w-full bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs font-mono text-zinc-200 focus:outline-none focus:border-cyan-400"
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                    {(!selectedNode.data.parts || selectedNode.data.parts.length === 0) && (
                        <div className="text-center py-3 text-xs text-zinc-600 italic border border-dashed border-zinc-800 rounded">
                            No parts added yet.
                        </div>
                    )}
                </div>
            </div>
            {isSketchOpen && (
                <Sketchpad
                    title={selectedNode.data.title}
                    initialStrokes={initialStrokes}
                    onSave={saveSketchToNode}
                    onClose={() => {
                        setIsSketchOpen(false);
                        setEditingSketchId(null);
                    }}
                />
            )}
        </div>
    );
}