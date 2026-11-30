
import { ShoppingBag } from 'lucide-react';
import type { EngineeringNode } from '../types/project';
import { getPrintCost, calculateTotalBOMCost } from '../utils/projectCost';

interface BasketProps {
    nodes: EngineeringNode[];
    onSelectNode: (nodeId: string) => void;
}

export function Basket({ nodes, onSelectNode }: BasketProps) {
    const totalBOMCost = calculateTotalBOMCost(nodes);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-emerald-400" /> Bill of Materials
                </h3>
                <span className="text-xs font-mono text-emerald-400 font-bold">
                    Total: ${totalBOMCost.toFixed(2)}
                </span>
            </div>

            <p className="text-xs text-zinc-400">
                Aggregated components and 3D print costs across all nodes. Click any item to jump to its node.
            </p>

            <div className="space-y-2 mt-4">
                {nodes.map(n => {
                    const nodeParts = n.data.parts || [];
                    const printCost = getPrintCost(n.data.cadAsset);

                    return (
                        <div key={n.id}>
                            {printCost > 0 && (
                                <div
                                    onClick={() => onSelectNode(n.id)}
                                    className="p-2.5 rounded bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                                >
                                    <div>
                                        <div className="font-medium text-cyan-300">3D Print: {n.data.title}</div>
                                        <div className="text-[10px] text-zinc-500">Volume: {n.data.cadAsset?.calculatedVolumeCM3} cm³</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-mono text-cyan-400">${printCost.toFixed(2)}</div>
                                        <div className="text-[10px] text-zinc-500">{n.data.cadAsset?.infillPercent}% infill</div>
                                    </div>
                                </div>
                            )}

                            {nodeParts.map(p => (
                                <div
                                    key={p.id}
                                    onClick={() => onSelectNode(n.id)}
                                    className="p-2.5 rounded bg-zinc-950 border border-zinc-800 hover:border-cyan-500/50 cursor-pointer flex items-center justify-between text-xs transition-colors"
                                >
                                    <div>
                                        <div className="font-medium text-zinc-200">{p.name}</div>
                                        <div className="text-[10px] text-zinc-500">Node: {n.data.title}</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-mono text-cyan-400">${(p.unitPrice * p.quantity).toFixed(2)}</div>
                                        <div className="text-[10px] text-zinc-500">Qty: {p.quantity}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
