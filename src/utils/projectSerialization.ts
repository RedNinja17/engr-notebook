import type {
    ProjectFile,
    EngineeringNode,
    EngineeringEdge,
} from '../types/project';

export function serializeProject(
    project: ProjectFile,
    nodes: EngineeringNode[],
    edges: EngineeringEdge[],
): ProjectFile {
    return {
        ...project,
        lastModified: new Date().toISOString(),

        nodes: nodes.map(({ id, type, position, data }) => ({
            id,
            type,
            position: { ...position },
            data,
        })),

        edges: edges.map(({ id, source, target, label }) => ({
            id,
            source,
            target,
            ...(label !== undefined ? { label } : {}),
        })),
    };
}