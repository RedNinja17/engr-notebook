import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Edit3, X } from 'lucide-react';
import type { SketchStroke } from '../types/project';
type SketchTool = 'pen' | 'eraser';
const SKETCH_COLORS = ['#38bdf8', '#f87171', '#facc15'];
interface Camera {
    x: number;
    y: number;
    zoom: number;
}

interface SketchpadProps {
    title: string;
    initialStrokes?: SketchStroke[];
    onSave: (strokes: SketchStroke[]) => void;
    onClose: () => void;
}

export function Sketchpad({ title, initialStrokes = [], onSave, onClose }: SketchpadProps) {
    //general drawing
    const [isDrawing, setIsDrawing] = useState(false);
    const [currentStrokes, setCurrentStrokes] = useState<SketchStroke[]>(initialStrokes);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    //tool
    const [activeTool, setActiveTool] = useState<SketchTool>('pen');
    const [activeColor, setActiveColor] = useState(SKETCH_COLORS[0]);
    const [penSize, setPenSize] = useState(3);
    const [eraserSize, setEraserSize] = useState(16);
    const activeSize = activeTool === 'pen' ? penSize : eraserSize;
    const [showSizePreview, setShowSizePreview] = useState(false);
    const sizePreviewTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
    //camera
    const [cursorPosition, setCursorPosition] = useState<{ x: number; y: number } | null>(null);
    const [camera, setCamera] = useState<Camera>({
        x: 0,
        y: 0,
        zoom: 1,
    });
    const [isPanning, setIsPanning] = useState(false);
    const panStartRef = useRef<{ x: number; y: number } | null>(null);

    const startDrawing = (e: MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        setIsDrawing(true);

        const rect = canvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;

        const x = (screenX - camera.x) / camera.zoom;
        const y = (screenY - camera.y) / camera.zoom;

        const newStroke: SketchStroke = activeTool === 'pen'
            ? { tool: 'pen', points: [[x, y]], color: activeColor, size: penSize }
            : { tool: 'eraser', points: [[x, y]], size: eraserSize };

        setCurrentStrokes(prev => [...prev, newStroke]);
    };

    const draw = (e: MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const x = (screenX - camera.x) / camera.zoom;
        const y = (screenY - camera.y) / camera.zoom;

        setCurrentStrokes(prev => {
            const lastStroke = prev[prev.length - 1];
            if (!lastStroke) return prev;

            const updatedStroke = {
                ...lastStroke,
                points: [...lastStroke.points, [x, y] as [number, number]],
            };

            return [...prev.slice(0, -1), updatedStroke];
        });
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    const undoLastStroke = () => {
        setCurrentStrokes(prev => prev.slice(0, -1));
    };

    const frameSketch = (strokes: SketchStroke[]) => {
        const canvas = canvasRef.current;
        if (!canvas || strokes.length === 0) return;

        const points = strokes.flatMap(stroke => stroke.points);

        const minX = Math.min(...points.map(point => point[0]));
        const maxX = Math.max(...points.map(point => point[0]));
        const minY = Math.min(...points.map(point => point[1]));
        const maxY = Math.max(...points.map(point => point[1]));

        const padding = 40;

        const drawingWidth = Math.max(1, maxX - minX);
        const drawingHeight = Math.max(1, maxY - minY);

        const zoomX = (canvas.width - padding * 2) / drawingWidth;
        const zoomY = (canvas.height - padding * 2) / drawingHeight;

        const zoom = Math.min(zoomX, zoomY, 5);

        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;

        setCamera({
            x: canvas.width / 2 - centerX * zoom,
            y: canvas.height / 2 - centerY * zoom,
            zoom,
        });
    };

    const startPanning = (e: MouseEvent<HTMLCanvasElement>) => {
        if (e.button !== 1) return;

        e.preventDefault();

        setIsPanning(true);
        panStartRef.current = {
            x: e.clientX - camera.x,
            y: e.clientY - camera.y,
        };
    };

    const pan = (e: MouseEvent<HTMLCanvasElement>) => {
        const panStart = panStartRef.current;
        if (!isPanning || !panStart) return;

        setCamera(prev => ({
            ...prev,
            x: e.clientX - panStart.x,
            y: e.clientY - panStart.y,
        }));
    };

    const stopPanning = () => {
        setIsPanning(false);
        panStartRef.current = null;
    };

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');

        if (!canvas || !ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        ctx.save();

        ctx.translate(camera.x, camera.y);
        ctx.scale(camera.zoom, camera.zoom);

        currentStrokes.forEach(stroke => {
            ctx.globalCompositeOperation =
                stroke.tool === 'eraser' ? 'destination-out' : 'source-over';

            if (stroke.tool === 'pen') {
                ctx.strokeStyle = stroke.color;
            }

            ctx.lineWidth = stroke.size;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            ctx.beginPath();

            stroke.points.forEach((point, index) => {
                if (index === 0) {
                    ctx.moveTo(point[0], point[1]);
                } else {
                    ctx.lineTo(point[0], point[1]);
                }
            });

            ctx.stroke();
        });
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
    }, [currentStrokes, camera]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const handleWheel = (e: WheelEvent) => {
            e.preventDefault();

            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;

            setCamera(prev => {
                const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
                const newZoom = Math.min(5, Math.max(0.1, prev.zoom * zoomFactor));

                return {
                    x: mouseX - (mouseX - prev.x) * (newZoom / prev.zoom),
                    y: mouseY - (mouseY - prev.y) * (newZoom / prev.zoom),
                    zoom: newZoom,
                };
            });
        };

        canvas.addEventListener('wheel', handleWheel, { passive: false });

        return () => {
            canvas.removeEventListener('wheel', handleWheel);
        };
    }, []);

    useEffect(() => {
        return () => {
            if (sizePreviewTimeout.current) {
                clearTimeout(sizePreviewTimeout.current);
            }
        };
    }, []);

    useEffect(() => {
        frameSketch(initialStrokes);
    }, []);

    const updateCursorPosition = (e: MouseEvent<HTMLCanvasElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();

        setCursorPosition({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        });
    };

    const showSizeAdjustmentPreview = () => {
        setShowSizePreview(true);

        if (sizePreviewTimeout.current) {
            clearTimeout(sizePreviewTimeout.current);
        }

        sizePreviewTimeout.current = setTimeout(() => {
            setShowSizePreview(false);
        }, 750);
    };

    return (
        <div>
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-[700px] flex flex-col shadow-2xl overflow-hidden">
                    <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
                        <h3 className="font-bold text-sm text-cyan-400 flex items-center gap-2">
                            <Edit3 className="w-4 h-4" /> Sketchpad — {title}
                        </h3>
                        <button
                            onClick={() => onClose()}
                            className="text-zinc-400 hover:text-zinc-100 p-1 cursor-pointer"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="p-4 bg-zinc-950 flex justify-center">
                        <div className="relative">
                            <canvas
                                ref={canvasRef}
                                width={640}
                                height={380}
                                onMouseEnter={updateCursorPosition}
                                onMouseDown={(e) => {
                                    if (e.button === 1) {
                                        startPanning(e);
                                    } else if (e.button === 0) {
                                        startDrawing(e);
                                    }
                                }}
                                onMouseMove={(e) => {
                                    updateCursorPosition(e);

                                    if (isPanning) {
                                        pan(e);
                                    } else if (isDrawing) {
                                        draw(e);
                                    }
                                }}
                                onMouseUp={() => {
                                    stopDrawing();
                                    stopPanning();
                                }}
                                onMouseLeave={() => {
                                    stopDrawing();
                                    stopPanning();
                                    setCursorPosition(null);
                                }}
                                onAuxClick={(e) => e.preventDefault()}
                                className="bg-zinc-900 rounded-lg border border-zinc-800 cursor-none shadow-inner"
                            />

                            {cursorPosition && !isPanning && (
                                <div
                                    className="absolute rounded-full pointer-events-none"
                                    style={{
                                        left: cursorPosition.x,
                                        top: cursorPosition.y,
                                        width: activeSize * camera.zoom,
                                        height: activeSize * camera.zoom,
                                        transform: 'translate(-50%, -50%)',
                                        border: `1px solid ${activeTool === 'pen' ? activeColor : '#ffffff'}`,
                                        backgroundColor: activeTool === 'pen'
                                            ? `${activeColor}22`
                                            : 'rgba(255,255,255,0.15)',
                                    }}
                                />
                            )}

                            {showSizePreview && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className="flex flex-col items-center gap-3">
                                        <div
                                            className="rounded-full border-2"
                                            style={{
                                                width: activeSize * camera.zoom,
                                                height: activeSize * camera.zoom,
                                                maxWidth: 180,
                                                maxHeight: 180,
                                                borderColor: activeTool === 'pen' ? activeColor : '#ffffff',
                                                backgroundColor: activeTool === 'pen'
                                                    ? `${activeColor}22`
                                                    : 'rgba(255,255,255,0.15)',
                                            }}
                                        />

                                        <div className="px-3 py-1.5 rounded-lg bg-black/80 border border-zinc-700 text-center">
                                            <p className="text-xs text-white font-medium">
                                                {activeTool === 'pen' ? 'Pen' : 'Eraser'}
                                            </p>
                                            <p className="text-[10px] text-zinc-400">
                                                {Math.round(activeSize * camera.zoom)} px on screen
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center gap-2 mr-auto">
                        <button
                            onClick={() => setActiveTool('pen')}
                            className={`px-3 py-2 rounded text-xs ${activeTool === 'pen'
                                ? 'bg-cyan-500 text-zinc-950'
                                : 'bg-zinc-800 text-zinc-300'
                                }`}
                        >
                            Pen
                        </button>

                        <button
                            onClick={() => setActiveTool('eraser')}
                            className={`px-3 py-2 rounded text-xs ${activeTool === 'eraser'
                                ? 'bg-cyan-500 text-zinc-950'
                                : 'bg-zinc-800 text-zinc-300'
                                }`}
                        >
                            Eraser
                        </button>
                    </div>
                    <div className="flex items-center gap-2">
                        {SKETCH_COLORS.map(color => (
                            <button
                                key={color}
                                onClick={() => setActiveColor(color)}
                                className={`w-6 h-6 rounded-full border-2 ${activeColor === color
                                    ? 'border-white scale-110'
                                    : 'border-transparent'
                                    }`}
                                style={{ backgroundColor: color }}
                                title={`Select ${color}`}
                            />
                        ))}
                    </div>
                    <div className="flex items-center gap-3">
                        <label className="text-sm text-gray-400">
                            Size: {activeSize}px
                        </label>

                        <input
                            type="range"
                            min={activeTool === 'pen' ? 1 : 5}
                            max={activeTool === 'pen' ? 30 : 100}
                            value={activeSize}
                            onChange={(e) => {
                                const size = Number(e.target.value);

                                if (activeTool === 'pen') {
                                    setPenSize(size);
                                } else {
                                    setEraserSize(size);
                                }

                                showSizeAdjustmentPreview();
                            }}
                        />
                    </div>
                    <div className="p-4 border-t border-zinc-800 flex justify-end gap-2">
                        <button
                            onClick={undoLastStroke}
                            disabled={currentStrokes.length === 0}
                            className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs text-zinc-300 font-medium cursor-pointer"
                        >
                            Undo
                        </button>
                        <button
                            onClick={() => setCurrentStrokes([])}
                            className="px-4 py-2 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 font-medium cursor-pointer"
                        >
                            Clear
                        </button>
                        <button
                            onClick={() => onSave(currentStrokes)}
                            className="px-4 py-2 rounded bg-cyan-500 hover:bg-cyan-400 text-xs text-zinc-950 font-semibold cursor-pointer"
                        >
                            Save Sketch to Node
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}