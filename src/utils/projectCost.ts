import type { EngineeringNode, CADPart } from '../types/project';
import calculatePrintCost from './printCost';

export function getPrintCost(cadAsset: CADPart | undefined): number {
    if (!cadAsset) return 0;

    return calculatePrintCost(
        cadAsset.calculatedVolumeCM3,
        cadAsset.filamentDensity,
        cadAsset.infillPercent,
        cadAsset.waste,
        cadAsset.pricePerGram,
    );
}

export function calculateTotalBOMCost(nodes: EngineeringNode[]): number {
    return nodes.reduce((sum, node) => {
        const partsSum = node.data.parts.reduce(
            (partSum, part) => partSum + part.unitPrice * part.quantity,
            0,
        );

        return sum + partsSum + getPrintCost(node.data.cadAsset);
    }, 0);
}