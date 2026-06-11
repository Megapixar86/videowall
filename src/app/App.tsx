import { useState } from "react";
import { Monitor, Server, Camera, Cpu, ChevronRight, LayoutGrid } from "lucide-react";

{/* MARKER-MAKE-KIT-INVOKED */}

// Panel physical dimensions in mm (width × height)
const PANEL_SPECS: Record<string, { w: number; h: number; bezel: number; power: number; label: string }> = {
  "55": { w: 1213, h: 682, bezel: 3.5, power: 180, label: '55"' },
  "46": { w: 1018, h: 572, bezel: 5.3, power: 130, label: '46"' },
};

type MountType = "wall" | "floor";

interface CalcResult {
  totalPanels: number;
  rows: number;
  cols: number;
  wallWidth: number;
  wallHeight: number;
  totalArea: number;
  totalPower: number;
  videoProcessors: number;
  networkSwitches: number;
  decodingChannels: number;
  streamBandwidth: number;
  serverCount: number;
  mountDescription: string;
}

function calcOptimalLayout(count: number): { rows: number; cols: number } {
  const sqrt = Math.sqrt(count);
  const floor = Math.floor(sqrt);
  for (let cols = Math.ceil(sqrt); cols >= floor; cols--) {
    const rows = Math.ceil(count / cols);
    if (rows * cols >= count) return { rows, cols };
  }
  return { rows: 1, cols: count };
}

function calculate(params: {
  panelSize: string;
  panelCount: number;
  customWidth: number | null;
  customHeight: number | null;
  mountType: MountType;
  videoStreams: number;
  armCount: number;
}): CalcResult {
  const { panelSize, panelCount, customWidth, customHeight, mountType, videoStreams, armCount } = params;
  const spec = PANEL_SPECS[panelSize];

  let rows: number, cols: number, totalPanels: number;

  if (customWidth && customHeight) {
    cols = Math.floor((customWidth * 1000) / spec.w);
    rows = Math.floor((customHeight * 1000) / spec.h);
    totalPanels = rows * cols;
  } else {
    totalPanels = panelCount;
    const layout = calcOptimalLayout(totalPanels);
    rows = layout.rows;
    cols = layout.cols;
  }

  const wallWidth = Math.round((cols * spec.w + (cols - 1) * spec.bezel) / 10) / 100;
  const wallHeight = Math.round((rows * spec.h + (rows - 1) * spec.bezel) / 10) / 100;
  const totalArea = Math.round(wallWidth * wallHeight * 100) / 100;
  const totalPower = totalPanels * spec.power;

  // 1 processor handles up to 16 panels and up to 32 streams
  const processorsByPanels = Math.ceil(totalPanels / 16);
  const processorsByStreams = Math.ceil((videoStreams + armCount) / 32);
  const videoProcessors = Math.max(processorsByPanels, processorsByStreams, 1);

  const decodingChannels = videoStreams + armCount;
  const streamBandwidth = Math.round(videoStreams * 8 + armCount * 2);
  const networkSwitches = Math.ceil(decodingChannels / 24);
  const serverCount = Math.ceil(armCount / 4);

  const mountDescription =
    mountType === "wall"
      ? `Настенное крепление: несущая конструкция ${wallWidth.toFixed(2)} × ${wallHeight.toFixed(2)} м`
      : `Напольная стойка: ${cols} колонн, высота ${wallHeight.toFixed(2)} м`;

  return {
    totalPanels,
    rows,
    cols,
    wallWidth,
    wallHeight,
    totalArea,
    totalPower,
    videoProcessors,
    networkSwitches,
    decodingChannels,
    streamBandwidth,
    serverCount,
    mountDescription,
  };
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs tracking-widest uppercase mb-3" style={{ color: "var(--muted-foreground)" }}>
      {children}
    </p>
  );
}

function FieldGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label style={{ color: "var(--muted-foreground)", fontSize: "0.75rem", letterSpacing: "0.05em", textTransform: "uppercase" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function StyledInput({ value, onChange, min, placeholder }: {
  value: string;
  onChange: (v: string) => void;
  min?: number;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      min={min}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2 rounded border outline-none transition-all"
      style={{
        background: "var(--input-background)",
        color: "var(--foreground)",
        borderColor: "var(--border)",
      }}
      onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
      onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
    />
  );
}

function ResultRow({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b" style={{ borderColor: "var(--border)" }}>
      <span style={{ color: "var(--muted-foreground)", fontSize: "0.875rem" }}>{label}</span>
      <span className="font-mono" style={{ color: "var(--accent)", fontSize: "0.9rem" }}>
        {value}
        {unit && <span style={{ color: "var(--muted-foreground)", marginLeft: "4px", fontSize: "0.75rem" }}>{unit}</span>}
      </span>
    </div>
  );
}

export default function App() {
  const [panelSize, setPanelSize] = useState<string>("55");
  const [panelCount, setPanelCount] = useState<string>("9");
  const [useCustomSize, setUseCustomSize] = useState(false);
  const [customWidth, setCustomWidth] = useState<string>("");
  const [customHeight, setCustomHeight] = useState<string>("");
  const [mountType, setMountType] = useState<MountType>("wall");
  const [videoStreams, setVideoStreams] = useState<string>("16");
  const [armCount, setArmCount] = useState<string>("4");
  const [result, setResult] = useState<CalcResult | null>(null);

  const handleCalc = () => {
    const count = parseInt(panelCount) || 1;
    const streams = parseInt(videoStreams) || 0;
    const arms = parseInt(armCount) || 0;
    const cw = useCustomSize && customWidth ? parseFloat(customWidth) : null;
    const ch = useCustomSize && customHeight ? parseFloat(customHeight) : null;

    setResult(
      calculate({
        panelSize,
        panelCount: count,
        customWidth: cw,
        customHeight: ch,
        mountType,
        videoStreams: streams,
        armCount: arms,
      })
    );
  };

  return (
    <div className="min-h-screen size-full flex flex-col" style={{ background: "var(--background)", color: "var(--foreground)" }}>
      {/* Header */}
      <header className="border-b px-8 py-4 flex items-center gap-3" style={{ borderColor: "var(--border)", background: "var(--card)" }}>
        <LayoutGrid size={20} style={{ color: "var(--accent)" }} />
        <span className="tracking-widest uppercase text-sm" style={{ color: "var(--muted-foreground)" }}>
          VideoWall
        </span>
        <ChevronRight size={14} style={{ color: "var(--border)" }} />
        <span className="text-sm">Калькулятор конфигурации</span>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row gap-0">
        {/* Left panel — inputs */}
        <section className="lg:w-[480px] w-full border-r flex flex-col gap-0" style={{ borderColor: "var(--border)" }}>

          {/* Block 1: Panel size */}
          <div className="px-6 py-5 border-b" style={{ borderColor: "var(--border)" }}>
            <SectionLabel>01 — Размер панели</SectionLabel>
            <div className="grid grid-cols-2 gap-3">
              {(["55", "46"] as const).map((size) => {
                const spec = PANEL_SPECS[size];
                const active = panelSize === size;
                return (
                  <button
                    key={size}
                    onClick={() => setPanelSize(size)}
                    className="flex flex-col items-start p-4 rounded border transition-all text-left"
                    style={{
                      background: active ? "var(--primary)" : "var(--secondary)",
                      borderColor: active ? "var(--accent)" : "var(--border)",
                      color: active ? "var(--primary-foreground)" : "var(--foreground)",
                    }}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Monitor size={16} style={{ color: active ? "var(--primary-foreground)" : "var(--accent)" }} />
                      <span style={{ fontFamily: "monospace" }}>{spec.label}</span>
                    </div>
                    <span className="text-xs" style={{ color: active ? "rgba(255,255,255,0.7)" : "var(--muted-foreground)" }}>
                      {spec.w} × {spec.h} мм
                    </span>
                    <span className="text-xs" style={{ color: active ? "rgba(255,255,255,0.6)" : "var(--muted-foreground)" }}>
                      Рамка {spec.bezel} мм · {spec.power} Вт
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Block 2: Panel count / installation size */}
          <div className="px-6 py-5 border-b" style={{ borderColor: "var(--border)" }}>
            <SectionLabel>02 — Количество панелей</SectionLabel>
            <FieldGroup label="Количество панелей">
              <StyledInput value={panelCount} onChange={setPanelCount} min={1} placeholder="например, 9" />
            </FieldGroup>
            <label className="flex items-center gap-3 mt-4 cursor-pointer group">
              <div
                onClick={() => setUseCustomSize(!useCustomSize)}
                className="w-4 h-4 rounded flex items-center justify-center border transition-all cursor-pointer flex-shrink-0"
                style={{
                  background: useCustomSize ? "var(--accent)" : "transparent",
                  borderColor: useCustomSize ? "var(--accent)" : "var(--muted-foreground)",
                }}
              >
                {useCustomSize && (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path d="M2 5l2.5 2.5L8 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
              <span
                className="text-sm"
                style={{ color: useCustomSize ? "var(--foreground)" : "var(--muted-foreground)" }}
                onClick={() => setUseCustomSize(!useCustomSize)}
              >
                Задать размер места установки (м)
              </span>
            </label>
            {useCustomSize && (
              <div className="grid grid-cols-2 gap-3 mt-3">
                <FieldGroup label="Ширина, м">
                  <StyledInput value={customWidth} onChange={setCustomWidth} min={0.1} placeholder="напр. 4.5" />
                </FieldGroup>
                <FieldGroup label="Высота, м">
                  <StyledInput value={customHeight} onChange={setCustomHeight} min={0.1} placeholder="напр. 2.5" />
                </FieldGroup>
              </div>
            )}
          </div>

          {/* Block 3: Mount type */}
          <div className="px-6 py-5 border-b" style={{ borderColor: "var(--border)" }}>
            <SectionLabel>03 — Тип крепежа</SectionLabel>
            <div className="grid grid-cols-2 gap-3">
              {([
                { value: "wall", label: "Настенный", desc: "Крепление к несущей стене или перегородке" },
                { value: "floor", label: "Напольный", desc: "Напольные стойки и рамы" },
              ] as const).map((opt) => {
                const active = mountType === opt.value;
                return (
                  <button
                    key={opt.value}
                    onClick={() => setMountType(opt.value)}
                    className="flex flex-col items-start p-4 rounded border transition-all text-left"
                    style={{
                      background: active ? "var(--primary)" : "var(--secondary)",
                      borderColor: active ? "var(--accent)" : "var(--border)",
                      color: active ? "var(--primary-foreground)" : "var(--foreground)",
                    }}
                  >
                    <span style={{ fontFamily: "monospace", marginBottom: "4px" }}>{opt.label}</span>
                    <span className="text-xs" style={{ color: active ? "rgba(255,255,255,0.65)" : "var(--muted-foreground)" }}>
                      {opt.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Block 4: Video streams */}
          <div className="px-6 py-5 border-b" style={{ borderColor: "var(--border)" }}>
            <SectionLabel>04 — Видеопотоки от камер</SectionLabel>
            <FieldGroup label="Количество камер / потоков">
              <div className="relative">
                <StyledInput value={videoStreams} onChange={setVideoStreams} min={0} placeholder="напр. 16" />
                <Camera size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--muted-foreground)" }} />
              </div>
            </FieldGroup>
          </div>

          {/* Block 5: ARMs */}
          <div className="px-6 py-5 border-b" style={{ borderColor: "var(--border)" }}>
            <SectionLabel>05 — АРМ на видеостене</SectionLabel>
            <FieldGroup label="Количество АРМ (рабочих мест)">
              <div className="relative">
                <StyledInput value={armCount} onChange={setArmCount} min={0} placeholder="напр. 4" />
                <Cpu size={14} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--muted-foreground)" }} />
              </div>
            </FieldGroup>
          </div>

          {/* Calc button */}
          <div className="px-6 py-5">
            <button
              onClick={handleCalc}
              className="w-full py-3 rounded flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
              style={{ background: "var(--primary)", color: "var(--primary-foreground)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--accent)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "var(--primary)")}
            >
              <Server size={16} />
              Рассчитать конфигурацию
            </button>
          </div>
        </section>

        {/* Right panel — results */}
        <section className="flex-1 px-8 py-6">
          {!result ? (
            <div className="h-full flex flex-col items-center justify-center gap-3" style={{ color: "var(--muted-foreground)" }}>
              <LayoutGrid size={48} style={{ opacity: 0.2 }} />
              <p className="text-sm tracking-wide">Заполните параметры и нажмите «Рассчитать»</p>
            </div>
          ) : (
            <div className="max-w-xl">
              <h2 className="mb-1" style={{ color: "var(--foreground)" }}>Результат расчёта</h2>
              <p className="text-sm mb-6" style={{ color: "var(--muted-foreground)" }}>
                Видеостена {PANEL_SPECS[panelSize].label} ·{" "}
                {mountType === "wall" ? "Настенный монтаж" : "Напольные стойки"}
              </p>

              {/* Topology */}
              <div className="rounded border p-4 mb-6" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
                <p className="text-xs uppercase tracking-widest mb-3" style={{ color: "var(--accent)" }}>
                  Топология видеостены
                </p>
                <div className="grid grid-cols-3 gap-4 mb-4">
                  {Array.from({ length: result.rows }).map((_, r) => (
                    <div key={r} className="flex gap-1 col-span-3 justify-center">
                      {Array.from({ length: result.cols }).map((_, c) => (
                        <div
                          key={c}
                          className="rounded-sm"
                          style={{
                            width: `${Math.min(48, 280 / result.cols)}px`,
                            height: `${Math.min(28, 160 / result.rows)}px`,
                            background: "var(--primary)",
                            opacity: 0.85,
                            border: "1px solid var(--accent)",
                          }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
                <p className="text-center text-sm font-mono" style={{ color: "var(--muted-foreground)" }}>
                  {result.cols} × {result.rows} = {result.totalPanels} панел{result.totalPanels === 1 ? "ь" : result.totalPanels < 5 ? "и" : "ей"}
                </p>
              </div>

              {/* Dimensions */}
              <div className="rounded border p-4 mb-4" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
                <p className="text-xs uppercase tracking-widest mb-3" style={{ color: "var(--accent)" }}>Габариты и электропитание</p>
                <ResultRow label="Ширина видеостены" value={result.wallWidth.toFixed(2)} unit="м" />
                <ResultRow label="Высота видеостены" value={result.wallHeight.toFixed(2)} unit="м" />
                <ResultRow label="Общая площадь экрана" value={result.totalArea.toFixed(2)} unit="м²" />
                <ResultRow label="Суммарная мощность" value={result.totalPower} unit="Вт" />
              </div>

              {/* AV equipment */}
              <div className="rounded border p-4 mb-4" style={{ background: "var(--card)", borderColor: "var(--border)" }}>
                <p className="text-xs uppercase tracking-widest mb-3" style={{ color: "var(--accent)" }}>Оборудование управления</p>
                <ResultRow label="Видеопроцессоры (видеостена)" value={result.videoProcessors} unit="шт." />
                <ResultRow label="Серверы АРМ" value={result.serverCount} unit="шт." />
                <ResultRow label="Каналов декодирования" value={result.decodingChannels} unit="кан." />
                <ResultRow label="Сетевых коммутаторов" value={result.networkSwitches} unit="шт." />
                <ResultRow label="Пропускная способность сети" value={result.streamBandwidth} unit="Мбит/с" />
              </div>

              {/* Mount */}
              <div className="rounded border p-3" style={{ background: "var(--secondary)", borderColor: "var(--border)" }}>
                <p className="text-xs" style={{ color: "var(--muted-foreground)" }}>{result.mountDescription}</p>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
