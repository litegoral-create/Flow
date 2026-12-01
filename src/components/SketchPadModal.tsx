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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-md pt-[var(--sat)] sm:p-4 animate-ios-fade"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sketch-pad-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[calc(100dvh-var(--sat)-0.75rem)] flex flex-col bg-[#1F2127] border border-white/10 rounded-t-[26px] sm:rounded-[24px] shadow-2xl overflow-hidden pb-[var(--sab)] sm:pb-0 animate-ios-sheet">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
          <h2 id="sketch-pad-title" className="text-base font-bold text-white">
            Sketch & Markup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sketch pad"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawing Toolbar */}
        <div className="px-4 py-2.5 bg-[#18191E] border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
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
                className={`min-h-[36px] px-2.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold rounded-xl transition-colors ${
                  tool === id
                    ? 'bg-[#F26C4F] text-white'
                    : 'bg-white/[0.06] text-white/75 border border-white/10 hover:bg-white/10'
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
                    ? 'border-white scale-110 ring-2 ring-[#F26C4F]/60'
                    : 'border-white/25'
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
              className="h-9 px-2 text-xs font-mono bg-[#121317] border border-white/10 rounded-xl text-white/85 [color-scheme:dark]"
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
              className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-white/[0.06] border border-white/10 rounded-xl text-white/75 hover:bg-white/10 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetCanvas}
              aria-label="Clear canvas"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-white/[0.06] border border-white/10 rounded-xl text-white/75 hover:bg-white/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Canvas (crisp paper sheet inside dark frame for clean ink contrast) */}
        <div className="p-3 bg-[#121317] flex-1 flex items-center justify-center overflow-hidden">
          <canvas
            ref={canvasRef}
            width={900}
            height={520}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="w-full aspect-[900/520] max-h-[52vh] bg-white border border-white/15 rounded-xl touch-none cursor-crosshair shadow-lg"
          />
        </div>

        <div className="px-4 py-3 border-t border-white/[0.08] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 text-sm font-medium text-white/80 bg-white/[0.06] border border-white/10 rounded-xl hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleInsert}
            className="min-h-[42px] px-4 py-2 text-sm font-semibold text-white bg-[#F26C4F] hover:bg-[#e45c3f] rounded-xl"
          >
            Insert Sketch
          </button>
        </div>
      </div>
    </div>
  );
}
