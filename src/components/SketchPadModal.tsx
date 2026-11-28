import { useEffect, useRef, useState } from 'react';
import { Eraser, Highlighter, PenTool, RotateCcw, Trash2, X } from 'lucide-react';

interface SketchPadModalProps {
  open: boolean;
  onInsert: (dataUrl: string) => void;
  onClose: () => void;
}

type Tool = 'pen' | 'highlighter' | 'eraser';

const INK_COLORS = [
  { label: 'Black', value: '#0f172a' },
  { label: 'Blue', value: '#2563eb' },
  { label: 'Red', value: '#dc2626' },
  { label: 'Green', value: '#059669' },
  { label: 'Amber', value: '#d97706' },
  { label: 'Violet', value: '#7c3aed' },
];

export function SketchPadModal({ open, onInsert, onClose }: SketchPadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const historyRef = useRef<string[]>([]);

  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#0f172a');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [canUndo, setCanUndo] = useState(false);

  const resetCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    historyRef.current = [canvas.toDataURL('image/png')];
    setCanUndo(false);
  };

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => resetCanvas(), 20);
    return () => window.clearTimeout(t);
  }, [open]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPointRef.current = pt;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.arc(
      pt.x,
      pt.y,
      (tool === 'highlighter' ? strokeWidth * 3.5 : tool === 'eraser' ? strokeWidth * 4 : strokeWidth) / 2,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = tool === 'eraser' ? '#ffffff' : color;
    ctx.globalAlpha = tool === 'highlighter' ? 0.25 : 1;
    ctx.fill();
    ctx.restore();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPointRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getPoint(e);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tool === 'eraser' ? '#ffffff' : color;
    ctx.globalAlpha = tool === 'highlighter' ? 0.25 : 1;
    ctx.lineWidth =
      tool === 'highlighter' ? strokeWidth * 3.5 : tool === 'eraser' ? strokeWidth * 4 : strokeWidth;
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPointRef.current = pt;
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const snap = canvas.toDataURL('image/png');
    historyRef.current = [...historyRef.current.slice(-14), snap];
    setCanUndo(historyRef.current.length > 1);
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    if (!canvas || historyRef.current.length <= 1) return;
    historyRef.current.pop();
    const prev = historyRef.current[historyRef.current.length - 1];
    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
    };
    img.src = prev;
    setCanUndo(historyRef.current.length > 1);
  };

  const handleInsert = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onInsert(canvas.toDataURL('image/png'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-[2px] pt-[var(--sat)] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sketch-pad-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[calc(100dvh-var(--sat)-0.75rem)] flex flex-col bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl shadow-lg overflow-hidden pb-[var(--sab)] sm:pb-0">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <h2 id="sketch-pad-title" className="text-base font-semibold text-slate-900">
            Sketch & Markup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sketch pad"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawing Toolbar */}
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {([
              { id: 'pen', label: 'Pen', Icon: PenTool },
              { id: 'highlighter', label: 'Highlighter', Icon: Highlighter },
              { id: 'eraser', label: 'Eraser', Icon: Eraser },
            ] as const).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTool(id)}
                aria-pressed={tool === id}
                className={`min-h-[36px] px-2.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium rounded-lg transition-colors ${
                  tool === id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {INK_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => {
                  setColor(c.value);
                  if (tool === 'eraser') setTool('pen');
                }}
                aria-label={`Ink color ${c.label}`}
                className={`w-6 h-6 rounded-full border-2 transition-transform ${
                  color === c.value && tool !== 'eraser'
                    ? 'border-slate-900 scale-110'
                    : 'border-white shadow-xs'
                }`}
                style={{ backgroundColor: c.value }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Stroke thickness"
              value={strokeWidth}
              onChange={(e) => setStrokeWidth(Number(e.target.value))}
              className="h-9 px-2 text-xs font-mono bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value={2}>Fine</option>
              <option value={3}>Medium</option>
              <option value={6}>Bold</option>
            </select>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              aria-label="Undo stroke"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetCanvas}
              aria-label="Clear canvas"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Canvas */}
        <div className="p-3 bg-slate-100 flex-1 flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={900}
            height={520}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full aspect-[900/520] max-h-[52vh] bg-white border border-slate-200 rounded-lg touch-none cursor-crosshair shadow-xs"
          />
        </div>

        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleInsert}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Insert Sketch
          </button>
        </div>
      </div>
    </div>
  );
}
