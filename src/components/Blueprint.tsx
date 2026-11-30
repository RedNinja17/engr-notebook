
import {
    ReactFlow,
    Background,
    Controls,
    MiniMap,
} from '@xyflow/react';
import type {
    Connection,
    NodeChangeset,
    EdgeChangeset,
    NodeMouseHandler,
    EdgeMouseHandler,
} from '@xyflow/react';

import type { EngineeringNode, EngineeringEdge } from '../types/project';
import { EngineeringNodeComponent } from './EngineeringNode';

interface BlueprintProps {
    nodes: EngineeringNode[];
    edges: EngineeringEdge[];
    onNodesChange: (changes: NodeChangeset<EngineeringNode>) => void;
    onEdgesChange: (changes: EdgeChangeset<EngineeringEdge>) => void;
    onConnect: (connection: Connection) => void;
    onNodeClick: NodeMouseHandler<EngineeringNode>;
    onPaneClick: () => void;
    onEdgeDoubleClick: EdgeMouseHandler<EngineeringEdge>;
}

const nodeTypes = {
    engineeringNode: EngineeringNodeComponent,
};

export function Blueprint({
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    onNodeClick,
    onPaneClick,
    onEdgeDoubleClick,
}: BlueprintProps) {
    return (
        <div className="flex-1 h-full relative">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                onNodeClick={onNodeClick}
                onPaneClick={onPaneClick}
                onEdgeDoubleClick={onEdgeDoubleClick}
                nodeTypes={nodeTypes}
                defaultEdgeOptions={{
                    style: { stroke: '#38bdf8', strokeWidth: 2 },
                    labelStyle: { fill: '#a1a1aa', fontWeight: 500, fontSize: 11 },
                    labelBgStyle: { fill: '#09090b', fillOpacity: 0.8 },
                    zIndex: -1,
                }}
                fitView
            >
                <Background color="#27272a" gap={24} size={1} />
                <Controls className="!bg-zinc-900 !border-zinc-800 !text-zinc-100 !rounded-lg" />
                <MiniMap
                    className="!bg-zinc-900 !border-zinc-800 !rounded-lg"
                    nodeColor="#38bdf8"
                    maskColor="rgba(9, 9, 11, 0.7)"
                />
            </ReactFlow>
        </div>
    );
}
