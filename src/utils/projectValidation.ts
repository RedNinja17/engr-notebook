import { z } from 'zod';

const nonEmptyString = z.string().min(1);
const finiteNumber = z.number().finite();
const nonNegativeNumber = finiteNumber.min(0);
const positiveNumber = finiteNumber.positive();

const AssetReferenceSchema = z.strictObject({
    id: nonEmptyString,
    name: nonEmptyString,
    mimeType: nonEmptyString,
    relativePath: nonEmptyString.refine(
        path =>
            !/^([a-zA-Z]:[\\/]|[\\/])/.test(path) &&
            !path.split(/[\\/]/).includes('..'),
        'invalid asset paths'
    ),
});

const PartSchema = z.strictObject({
    id: nonEmptyString,
    name: nonEmptyString,
    unit: nonEmptyString,
    unitPrice: nonNegativeNumber,
    quantity: nonNegativeNumber,
});

const AnimationRuleSchema = z.strictObject({
    partId: nonEmptyString,
    axis: z.enum(['X', 'Y', 'Z']),
    rpm: finiteNumber,
});

const CADPartSchema = z.strictObject({
    step: AssetReferenceSchema.optional(),
    glb: AssetReferenceSchema.optional(),
    calculatedVolumeCM3: nonNegativeNumber,
    filamentDensity: nonNegativeNumber,
    infillPercent: finiteNumber.min(0).max(100),
    waste: nonNegativeNumber,
    pricePerGram: nonNegativeNumber,
    animations: z.array(AnimationRuleSchema).optional(),
});

const SketchStrokeSchema = z.discriminatedUnion('tool', [
    z.strictObject({
        tool: z.literal('pen'),
        points: z.array(z.tuple([finiteNumber, finiteNumber])),
        color: nonEmptyString,
        size: positiveNumber,
    }),
    z.strictObject({
        tool: z.literal('eraser'),
        points: z.array(z.tuple([finiteNumber, finiteNumber])),
        size: positiveNumber,
    }),
]);

const NodeMediaSchema = z.discriminatedUnion('type', [
    z.strictObject({
        id: nonEmptyString,
        type: z.literal('image'),
        asset: AssetReferenceSchema,
        caption: z.string().optional(),
    }),
    z.strictObject({
        id: nonEmptyString,
        type: z.literal('sketch'),
        strokes: z.array(SketchStrokeSchema),
        caption: z.string().optional(),
    }),
]);

const EngineeringNodeDataSchema = z.strictObject({
    title: z.string(),
    notes: z.string(),
    cadAsset: CADPartSchema.optional(),
    parts: z.array(PartSchema),
    media: z.array(NodeMediaSchema),
});

const EngineeringNodeSchema = z.strictObject({
    id: nonEmptyString,
    type: z.literal('engineeringNode'),
    position: z.strictObject({
        x: finiteNumber,
        y: finiteNumber,
    }),
    data: EngineeringNodeDataSchema,
});

const EngineeringEdgeSchema = z.strictObject({
    id: nonEmptyString,
    source: nonEmptyString,
    target: nonEmptyString,
    label: z.string().optional(),
});

export const ProjectFileSchema = z.strictObject({
    projectName: nonEmptyString,
    version: nonEmptyString,
    lastModified: nonEmptyString,
    defaults: z.strictObject({
        pricePerGram: nonNegativeNumber,
        filamentDensity: nonNegativeNumber,
        waste: nonNegativeNumber,
    }),
    nodes: z.array(EngineeringNodeSchema),
    edges: z.array(EngineeringEdgeSchema),
}).superRefine((project, ctx) => {
    const nodeIds = new Set(project.nodes.map(node => node.id));

    // Every edge must connect existing nodes
    project.edges.forEach((edge, index) => {
        if (!nodeIds.has(edge.source)) {
            ctx.addIssue({
                code: 'custom',
                path: ['edges', index, 'source'],
                message: `Source node "${edge.source}" does not exist.`,
            });
        }

        if (!nodeIds.has(edge.target)) {
            ctx.addIssue({
                code: 'custom',
                path: ['edges', index, 'target'],
                message: `Target node "${edge.target}" does not exist.`,
            });
        }
    });
    if (nodeIds.size !== project.nodes.length) {
        ctx.addIssue({
            code: 'custom',
            path: ['nodes'],
            message: 'Node IDs must be unique.',
        });
    }
    const edgeIds = project.edges.map(edge => edge.id);

    if (new Set(edgeIds).size !== edgeIds.length) {
        ctx.addIssue({
            code: 'custom',
            path: ['edges'],
            message: 'Edge IDs must be unique.',
        });
    }
});

export function validateProjectFile(data: unknown) {
    return ProjectFileSchema.safeParse(data);
}