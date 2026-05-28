"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Atom,
  Calculator,
  Delete,
  Equal,
  History,
  LineChart,
  RotateCcw,
  Trash2
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Mode = "STANDARD" | "SCIENTIFIC" | "GRAPHING";
type AngleUnit = "RAD" | "DEG";

type CalculationResponse = {
  expression: string;
  result: string;
  mode: Mode;
  createdAt: string;
};

type HistoryEntry = {
  id: number;
  expression: string;
  result: string;
  mode: Mode;
  createdAt: string;
};

type GraphPoint = {
  x: number;
  y: number | null;
};

type GraphResponse = {
  expression: string;
  minX: number;
  maxX: number;
  points: GraphPoint[];
};

type KeyDefinition = {
  label: string;
  token?: string;
  action?: "clear" | "delete" | "evaluate";
  variant?: "default" | "secondary" | "subtle" | "accent" | "warning" | "ghost";
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const standardKeys: KeyDefinition[] = [
  { label: "AC", action: "clear", variant: "warning" },
  { label: "DEL", action: "delete", variant: "subtle" },
  { label: "%", token: "%", variant: "subtle" },
  { label: "/", token: "/", variant: "subtle" },
  { label: "7", token: "7", variant: "secondary" },
  { label: "8", token: "8", variant: "secondary" },
  { label: "9", token: "9", variant: "secondary" },
  { label: "*", token: "*", variant: "subtle" },
  { label: "4", token: "4", variant: "secondary" },
  { label: "5", token: "5", variant: "secondary" },
  { label: "6", token: "6", variant: "secondary" },
  { label: "-", token: "-", variant: "subtle" },
  { label: "1", token: "1", variant: "secondary" },
  { label: "2", token: "2", variant: "secondary" },
  { label: "3", token: "3", variant: "secondary" },
  { label: "+", token: "+", variant: "subtle" },
  { label: "0", token: "0", variant: "secondary" },
  { label: ".", token: ".", variant: "secondary" },
  { label: "()", token: "(", variant: "secondary" },
  { label: "=", action: "evaluate", variant: "accent" }
];

const scientificKeys: KeyDefinition[] = [
  { label: "sin", token: "sin(", variant: "subtle" },
  { label: "cos", token: "cos(", variant: "subtle" },
  { label: "tan", token: "tan(", variant: "subtle" },
  { label: "^", token: "^", variant: "subtle" },
  { label: "asin", token: "asin(", variant: "subtle" },
  { label: "acos", token: "acos(", variant: "subtle" },
  { label: "atan", token: "atan(", variant: "subtle" },
  { label: "!", token: "!", variant: "subtle" },
  { label: "log", token: "log(", variant: "subtle" },
  { label: "ln", token: "ln(", variant: "subtle" },
  { label: "sqrt", token: "sqrt(", variant: "subtle" },
  { label: "pi", token: "pi", variant: "subtle" },
  { label: "abs", token: "abs(", variant: "subtle" },
  { label: "exp", token: "exp(", variant: "subtle" },
  { label: "e", token: "e", variant: "subtle" },
  { label: ")", token: ")", variant: "subtle" }
];

const modeOptions: Array<{ value: Mode; label: string; icon: typeof Calculator }> = [
  { value: "STANDARD", label: "Standard", icon: Calculator },
  { value: "SCIENTIFIC", label: "Scientific", icon: Atom },
  { value: "GRAPHING", label: "Graphing", icon: LineChart }
];

export default function CalculatorPage() {
  const [mode, setMode] = useState<Mode>("STANDARD");
  const [angleUnit, setAngleUnit] = useState<AngleUnit>("RAD");
  const [expression, setExpression] = useState("0");
  const [result, setResult] = useState("0");
  const [status, setStatus] = useState("Ready");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [graphExpression, setGraphExpression] = useState("sin(x)");
  const [minX, setMinX] = useState("-10");
  const [maxX, setMaxX] = useState("10");
  const [graph, setGraph] = useState<GraphResponse | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const visibleKeys = mode === "STANDARD" ? standardKeys : [...scientificKeys, ...standardKeys];

  const loadHistory = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/history`);
      if (!response.ok) {
        return;
      }
      setHistory(await response.json());
    } catch {
      setStatus("Backend unavailable");
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const applyToken = (key: KeyDefinition) => {
    if (key.action === "clear") {
      setExpression("0");
      setResult("0");
      setStatus("Ready");
      return;
    }
    if (key.action === "delete") {
      setExpression((current) => (current.length <= 1 ? "0" : current.slice(0, -1)));
      return;
    }
    if (key.action === "evaluate") {
      void calculate();
      return;
    }
    if (!key.token) {
      return;
    }
    const token = key.token;
    setExpression((current) => {
      if (current === "0" && /^[0-9.a-zA-Z(]/.test(token)) {
        return token;
      }
      return `${current}${token}`;
    });
  };

  const calculate = async () => {
    setIsBusy(true);
    setStatus("Calculating");
    try {
      const response = await fetch(`${API_URL}/api/calculate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ expression, mode, angleUnit })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Calculation failed");
      }
      const calculation = payload as CalculationResponse;
      setResult(calculation.result);
      setExpression(calculation.result);
      setStatus("Ready");
      await loadHistory();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Calculation failed");
    } finally {
      setIsBusy(false);
    }
  };

  const drawGraph = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setIsBusy(true);
    setStatus("Sampling graph");
    try {
      const response = await fetch(`${API_URL}/api/graph`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expression: graphExpression,
          minX: Number(minX),
          maxX: Number(maxX),
          samples: 320,
          angleUnit
        })
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "Graph failed");
      }
      setGraph(payload as GraphResponse);
      setStatus("Ready");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Graph failed");
    } finally {
      setIsBusy(false);
    }
  };

  const clearHistory = async () => {
    await fetch(`${API_URL}/api/history`, { method: "DELETE" });
    setHistory([]);
  };

  useEffect(() => {
    if (mode === "GRAPHING" && graph === null) {
      void drawGraph();
    }
    // Initial graphing should run only when graphing is first opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, graph]);

  return (
    <main className="min-h-screen px-4 py-4 text-slate-950 sm:px-6 lg:px-8">
      <header className="mx-auto flex max-w-7xl flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-slate-950 text-white">
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Scientific Calculator</h1>
            <p className="text-sm text-slate-500">{status}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="grid grid-cols-3 rounded-md border border-slate-200 bg-white p-1">
            {modeOptions.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMode(option.value)}
                  className={cn(
                    "flex h-9 items-center justify-center gap-2 rounded px-3 text-sm font-medium text-slate-600",
                    mode === option.value && "bg-slate-950 text-white"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{option.label}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 rounded-md border border-slate-200 bg-white p-1">
            {(["RAD", "DEG"] as AngleUnit[]).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => setAngleUnit(unit)}
                className={cn(
                  "h-9 rounded px-3 text-sm font-medium text-slate-600",
                  angleUnit === unit && "bg-emerald-600 text-white"
                )}
              >
                {unit}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 py-5 lg:grid-cols-[minmax(300px,460px)_minmax(0,1fr)]">
        <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
          <div className="rounded-md border border-slate-200 bg-slate-950 p-4 text-right text-white">
            <Input
              value={expression}
              onChange={(event) => setExpression(event.target.value)}
              className="h-12 border-slate-700 bg-slate-900 text-right text-lg text-white shadow-none focus-visible:ring-emerald-400"
              aria-label="Expression"
            />
            <div className="mt-3 flex min-h-12 items-center justify-end overflow-hidden text-3xl font-semibold">
              <span className="max-w-full truncate">{result}</span>
            </div>
          </div>

          <div className="mt-4 calculator-grid">
            {visibleKeys.map((key, index) => {
              const toolIcon = key.action === "clear" ? RotateCcw : key.action === "delete" ? Delete : key.action === "evaluate" ? Equal : null;
              const ToolIcon = toolIcon;
              return (
                <Button
                  key={`${key.label}-${index}`}
                  type="button"
                  variant={key.variant ?? "secondary"}
                  className="h-12 min-w-0 text-base"
                  onClick={() => applyToken(key)}
                  title={key.label}
                  disabled={isBusy && key.action === "evaluate"}
                >
                  {ToolIcon ? <ToolIcon className="h-4 w-4" aria-hidden="true" /> : key.label}
                  <span className="sr-only">{ToolIcon ? key.label : ""}</span>
                </Button>
              );
            })}
          </div>
        </section>

        {mode === "GRAPHING" ? (
          <GraphWorkspace
            expression={graphExpression}
            minX={minX}
            maxX={maxX}
            graph={graph}
            isBusy={isBusy}
            onExpressionChange={setGraphExpression}
            onMinXChange={setMinX}
            onMaxXChange={setMaxX}
            onSubmit={drawGraph}
          />
        ) : (
          <HistoryPanel history={history} onClear={clearHistory} />
        )}
      </div>
    </main>
  );
}

function GraphWorkspace({
  expression,
  minX,
  maxX,
  graph,
  isBusy,
  onExpressionChange,
  onMinXChange,
  onMaxXChange,
  onSubmit
}: {
  expression: string;
  minX: string;
  maxX: string;
  graph: GraphResponse | null;
  isBusy: boolean;
  onExpressionChange: (value: string) => void;
  onMinXChange: (value: string) => void;
  onMaxXChange: (value: string) => void;
  onSubmit: (event?: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-end">
        <form className="grid flex-1 gap-3 sm:grid-cols-[minmax(180px,1fr)_96px_96px_auto]" onSubmit={onSubmit}>
          <label className="grid gap-1 text-sm font-medium text-slate-600">
            f(x)
            <Input value={expression} onChange={(event) => onExpressionChange(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-600">
            min x
            <Input value={minX} onChange={(event) => onMinXChange(event.target.value)} />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-600">
            max x
            <Input value={maxX} onChange={(event) => onMaxXChange(event.target.value)} />
          </label>
          <Button type="submit" variant="accent" className="self-end" disabled={isBusy}>
            <Activity className="h-4 w-4" aria-hidden="true" />
            Plot
          </Button>
        </form>
      </div>
      <GraphCanvas graph={graph} />
    </section>
  );
}

function GraphCanvas({ graph }: { graph: GraphResponse | null }) {
  const view = useMemo(() => createGraphView(graph), [graph]);

  return (
    <div className="graph-grid mt-4 aspect-[4/3] min-h-[320px] overflow-hidden rounded-md border border-slate-200 bg-slate-50">
      <svg viewBox={`0 0 ${view.width} ${view.height}`} className="h-full w-full" role="img" aria-label="Graph plot">
        <rect width={view.width} height={view.height} fill="transparent" />
        {view.xAxis !== null && <line x1={0} y1={view.xAxis} x2={view.width} y2={view.xAxis} stroke="#94a3b8" strokeWidth="1.5" />}
        {view.yAxis !== null && <line x1={view.yAxis} y1={0} x2={view.yAxis} y2={view.height} stroke="#94a3b8" strokeWidth="1.5" />}
        {view.paths.map((path, index) => (
          <path key={index} d={path} fill="none" stroke={index % 2 === 0 ? "#047857" : "#0f766e"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {view.paths.length === 0 && (
          <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle" fill="#64748b" fontSize="15">
            Enter f(x) and plot
          </text>
        )}
      </svg>
    </div>
  );
}

function HistoryPanel({ history, onClear }: { history: HistoryEntry[]; onClear: () => void }) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-slate-600" aria-hidden="true" />
          <h2 className="text-base font-semibold">History</h2>
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onClear} title="Clear history" aria-label="Clear history">
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
      <div className="mt-3 grid max-h-[620px] gap-2 overflow-auto pr-1">
        {history.length === 0 ? (
          <div className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No calculations yet</div>
        ) : (
          history.map((entry) => (
            <article key={entry.id} className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <div className="truncate text-sm font-medium text-slate-700">{entry.expression}</div>
              <div className="mt-1 truncate text-xl font-semibold text-slate-950">{entry.result}</div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{entry.mode.toLowerCase()}</span>
                <time dateTime={entry.createdAt}>{new Date(entry.createdAt).toLocaleTimeString()}</time>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function createGraphView(graph: GraphResponse | null) {
  const width = 900;
  const height = 620;
  if (!graph || graph.points.length === 0) {
    return { width, height, paths: [] as string[], xAxis: height / 2, yAxis: width / 2 };
  }

  const finitePoints = graph.points.filter((point): point is { x: number; y: number } => typeof point.y === "number" && Number.isFinite(point.y));
  if (finitePoints.length === 0) {
    return { width, height, paths: [] as string[], xAxis: height / 2, yAxis: width / 2 };
  }

  const yValues = finitePoints.map((point) => point.y);
  let yMin = Math.min(...yValues);
  let yMax = Math.max(...yValues);
  if (Math.abs(yMax - yMin) < 1e-9) {
    yMin -= 1;
    yMax += 1;
  }

  const yPadding = (yMax - yMin) * 0.12;
  yMin -= yPadding;
  yMax += yPadding;

  const scaleX = (x: number) => ((x - graph.minX) / (graph.maxX - graph.minX)) * width;
  const scaleY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;

  const paths: string[] = [];
  let activePath = "";

  for (const point of graph.points) {
    if (typeof point.y !== "number" || !Number.isFinite(point.y)) {
      if (activePath) {
        paths.push(activePath);
        activePath = "";
      }
      continue;
    }
    const command = activePath ? "L" : "M";
    activePath += `${command}${scaleX(point.x).toFixed(2)},${scaleY(point.y).toFixed(2)} `;
  }

  if (activePath) {
    paths.push(activePath);
  }

  const xAxis = yMin <= 0 && yMax >= 0 ? scaleY(0) : null;
  const yAxis = graph.minX <= 0 && graph.maxX >= 0 ? scaleX(0) : null;

  return { width, height, paths, xAxis, yAxis };
}
