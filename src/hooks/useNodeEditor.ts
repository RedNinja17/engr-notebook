
import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

import type {
    EngineeringNode,
    EngineeringNodeData,
    Part,
    SketchStroke,
} from '../types/project';

interface UseNodeEditorProps {
    nodes: EngineeringNode[];
    setNodes: Dispatch<SetStateAction<EngineeringNode[]>>;
    selectedNodeId: string | null;
}

export default function useNodeEditor({
    nodes,
    setNodes,
    selectedNodeId,
}: UseNodeEditorProps) {
    const [editingSketchId, setEditingSketchId] = useState<string | null>(null);
    const [isSketchOpen, setIsSketchOpen] = useState(false);

    const selectedNode = nodes.find(n => n.id === selectedNodeId);

    const editingSketch = selectedNode?.data.media.find(
        media => media.id === editingSketchId
    );

    const initialStrokes =
        editingSketch?.type === 'sketch' ? editingSketch.strokes : [];

    const updateSelectedNodeData = (updates: Partial<EngineeringNodeData>) => {
        if (!selectedNodeId) return;

        setNodes(nds =>
            nds.map(node =>
                node.id === selectedNodeId
                    ? {
                        ...node,
                        data: {
                            ...node.data,
                            ...updates,
                        },
                    }
                    : node
            )
        );
    };

    const handleUpdateCADField = (field: string, value: number) => {
        if (!selectedNode?.data.cadAsset) return;

        updateSelectedNodeData({
            cadAsset: {
                ...selectedNode.data.cadAsset,
                [field]: value,
            },
        });
    };

    const handleAddPart = () => {
        if (!selectedNode) return;

        const newPart: Part = {
            id: 'part-' + Date.now(),
            name: 'New Component',
            unit: 'piece',
            unitPrice: 0,
            quantity: 1,
        };

        updateSelectedNodeData({
            parts: [...selectedNode.data.parts, newPart],
        });
    };

    const handleUpdatePart = (
        partId: string,
        field: keyof Part,
        value: string | number
    ) => {
        if (!selectedNode) return;

        updateSelectedNodeData({
            parts: selectedNode.data.parts.map(part =>
                part.id === partId
                    ? { ...part, [field]: value }
                    : part
            ),
        });
    };

    const handleDeletePart = (partId: string) => {
        if (!selectedNode) return;

        updateSelectedNodeData({
            parts: selectedNode.data.parts.filter(part => part.id !== partId),
        });
    };

    const saveSketchToNode = (strokes: SketchStroke[]) => {
        if (!selectedNode) return;

        const currentMedia = selectedNode.data.media || [];

        if (editingSketchId) {
            updateSelectedNodeData({
                media: currentMedia.map(item =>
                    item.id === editingSketchId && item.type === 'sketch'
                        ? { ...item, strokes }
                        : item
                ),
            });
        } else {
            updateSelectedNodeData({
                media: [
                    ...currentMedia,
                    {
                        id: 'sketch-' + Date.now(),
                        type: 'sketch',
                        strokes,
                        caption: 'Quick mechanical sketch',
                    },
                ],
            });
        }

        setEditingSketchId(null);
        setIsSketchOpen(false);
    };

    return {
        selectedNode,
        editingSketchId,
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
    };
}
