"use client";

import { useMemo, useState } from "react";
import { Search, LayoutGrid, List } from "lucide-react";
import {
  GATE_CATEGORIES,
  GATE_LIBRARY_UI,
  getGateColor,
  getPaletteGates,
} from "./gate-definitions";
import { GateSymbol, GateTooltipContent } from "./gate-symbol";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface GateLibraryProps {
  onDragStart: (gateType: string) => void;
  onDragEnd?: () => void;
  /** Larger tiles and text for learning workspace */
  variant?: "default" | "learning";
  /** Tap-to-select gate for touch / click placement */
  selectedGate?: string | null;
  onGateSelect?: (gateType: string | null) => void;
  /** Restricts the default palette to gates relevant to a lesson or challenge. */
  allowedTypes?: string[] | null;
}

export function GateLibrary({
  onDragStart,
  onDragEnd,
  variant = "default",
  selectedGate = null,
  onGateSelect,
  allowedTypes,
}: GateLibraryProps) {
  const [query, setQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showAllGates, setShowAllGates] = useState(false);
  const lessonScoped = allowedTypes !== undefined && allowedTypes !== null;

  const paletteGates = useMemo(() => getPaletteGates(), []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    let draggable = GATE_LIBRARY_UI.filter((g) => g.type !== "control");
    if (categoryFilter !== "all") {
      draggable = draggable.filter((g) => g.category === categoryFilter);
    }
    if (!q) return draggable;
    return draggable.filter(
      (g) =>
        g.label.toLowerCase().includes(q) ||
        g.type.toLowerCase().includes(q) ||
        g.fullName.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.qiskitExample.toLowerCase().includes(q)
    );
  }, [query, categoryFilter]);

  const filteredPalette = useMemo(() => {
    const types = new Set(filtered.map((g) => g.type));
    const allowed = new Set(allowedTypes ?? []);
    return paletteGates.filter(
      (g) => types.has(g.type) && (!lessonScoped || showAllGates || allowed.has(g.type))
    );
  }, [allowedTypes, filtered, lessonScoped, paletteGates, showAllGates]);

  const lessonPalette = useMemo(() => {
    if (!lessonScoped) return [];
    const types = new Set(filtered.map((g) => g.type));
    const allowed = new Set(allowedTypes ?? []);
    return paletteGates.filter((g) => types.has(g.type) && allowed.has(g.type));
  }, [allowedTypes, filtered, lessonScoped, paletteGates]);

  const SHORT_CATEGORY_LABELS: Record<string, string> = {
    single: "1-qubit",
    two: "2-qubit",
    three: "3-qubit",
    measurement: "Measure",
  };
  const categoryTabs = [
    { id: "all", label: "All" },
    ...GATE_CATEGORIES.filter((c) => c.id !== "modifier").map((c) => ({
      id: c.id,
      label: SHORT_CATEGORY_LABELS[c.id] ?? c.label,
    })),
  ];
  const gridClassName = cn(
    "grid gap-1.5 justify-start",
    variant === "learning"
      ? "grid-cols-[repeat(auto-fill,48px)]"
      : "grid-cols-[repeat(auto-fill,44px)]"
  );

  return (
    <TooltipProvider delayDuration={300}>
      <div
        className={cn(
          "flex h-full min-w-0 flex-col overflow-hidden",
          variant === "learning" && "learning-gate-library"
        )}
        data-tour="gates"
      >
        {(!lessonScoped || showAllGates) && (
          <div className="border-b border-[var(--color-border)] px-3 py-2.5">
            <div className="flex items-center gap-1.5">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search gates…"
                  aria-label="Search gates"
                  className="h-7 border-[var(--color-border)] bg-[var(--color-surface)] pl-7 text-xs"
                />
              </div>
              <div className="flex gap-0.5">
                <button
                  type="button"
                  className={cn(
                    "rounded p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-secondary)]",
                    !compact && "bg-[var(--color-secondary)] text-[var(--color-foreground)]"
                  )}
                  onClick={() => setCompact(false)}
                  title="Grid view"
                  aria-label="Grid view"
                  aria-pressed={!compact}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  className={cn(
                    "rounded p-1 text-[var(--color-muted-foreground)] hover:bg-[var(--color-secondary)]",
                    compact && "bg-[var(--color-secondary)] text-[var(--color-foreground)]"
                  )}
                  onClick={() => setCompact(true)}
                  title="List view"
                  aria-label="List view"
                  aria-pressed={compact}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div
              className="mt-2 flex flex-wrap gap-1 pb-0.5"
              role="tablist"
              aria-label="Gate categories"
            >
              {categoryTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={categoryFilter === tab.id}
                  className={cn(
                    "shrink-0 rounded px-2 py-0.5 text-xs font-medium transition-colors",
                    categoryFilter === tab.id
                      ? "bg-[var(--color-brand-subtle)] text-[var(--color-brand)]"
                      : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-secondary)]"
                  )}
                  onClick={() => setCategoryFilter(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="min-w-0 flex-1 overflow-y-auto p-2">
          {lessonScoped && !showAllGates && (
            <div className="mb-3">
              <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
                  For this lesson
                </p>
                <button
                  type="button"
                  className="text-xs text-[var(--color-brand)] hover:underline"
                  onClick={() => setShowAllGates(true)}
                >
                  Show all gates
                </button>
              </div>
              {lessonPalette.length === 0 ? (
                <p className="px-2 py-4 text-center text-xs text-[var(--color-muted-foreground)]">
                  No gates match your search.
                </p>
              ) : (
                <div className={gridClassName}>
                  {lessonPalette.map((gate) => (
                    <GateGridItem
                      key={gate.type}
                      gate={gate}
                      onDragStart={onDragStart}
                      onDragEnd={onDragEnd}
                      variant={variant}
                      selected={selectedGate === gate.type}
                      onGateSelect={onGateSelect}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
          {lessonScoped && showAllGates && (
            <button
              type="button"
              className="mb-2 px-1 text-xs text-[var(--color-brand)] hover:underline"
              onClick={() => setShowAllGates(false)}
            >
              Show lesson gates
            </button>
          )}
          {(!lessonScoped || showAllGates) &&
            (compact ? (
              GATE_CATEGORIES.map((category) => {
                const gates = filtered.filter((g) => g.category === category.id);
                if (gates.length === 0) return null;
                return (
                  <div key={category.id} className="mb-3">
                    <p className="mb-1.5 px-1 text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
                      {category.label}
                    </p>
                    <div className="space-y-0.5">
                      {gates.map((gate) => (
                        <GateListItem
                          key={gate.type}
                          gate={gate}
                          onDragStart={onDragStart}
                          onDragEnd={onDragEnd}
                          selected={selectedGate === gate.type}
                          onGateSelect={onGateSelect}
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            ) : filteredPalette.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-[var(--color-muted-foreground)]">
                No gates match your search.
              </p>
            ) : (
              (categoryFilter === "all"
                ? GATE_CATEGORIES.map((category) => ({
                    category,
                    gates: filteredPalette.filter((g) => g.category === category.id),
                  }))
                : [{ category: null, gates: filteredPalette }]
              ).map(({ category, gates }) => {
                if (gates.length === 0) return null;
                return (
                  <div key={category?.id ?? "filtered"} className="mb-3 last:mb-0">
                    {category && (
                      <p className="mb-1.5 px-1 text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
                        {category.label}
                      </p>
                    )}
                    <div className={gridClassName}>
                      {gates.map((gate) => (
                        <GateGridItem
                          key={gate.type}
                          gate={gate}
                          onDragStart={onDragStart}
                          onDragEnd={onDragEnd}
                          variant={variant}
                          selected={selectedGate === gate.type}
                          onGateSelect={onGateSelect}
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            ))}
        </div>
      </div>
    </TooltipProvider>
  );
}

function GateGridItem({
  gate,
  onDragStart,
  onDragEnd,
  variant = "default",
  selected = false,
  onGateSelect,
}: {
  gate: (typeof GATE_LIBRARY_UI)[0];
  onDragStart: (t: string) => void;
  onDragEnd?: () => void;
  variant?: "default" | "learning";
  selected?: boolean;
  onGateSelect?: (gateType: string | null) => void;
}) {
  const isLearning = variant === "learning";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          draggable
          role="button"
          tabIndex={0}
          aria-label={`${gate.fullName} gate`}
          aria-pressed={selected}
          onClick={() => {
            onGateSelect?.(selected ? null : gate.type);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onGateSelect?.(selected ? null : gate.type);
            }
          }}
          onDragStart={(e) => {
            e.dataTransfer.setData("text/plain", gate.type);
            e.dataTransfer.setData("gateType", gate.type);
            e.dataTransfer.effectAllowed = "copy";
            onDragStart(gate.type);
          }}
          onDragEnd={() => onDragEnd?.()}
          className={cn(
            "flex cursor-grab select-none flex-col items-center justify-center active:cursor-grabbing active:scale-95",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
            isLearning ? "h-12 w-12" : "h-11 w-11",
            getGateColor(gate),
            selected && "quanta-gate--selected"
          )}
        >
          <GateSymbol
            gate={gate}
            variant="palette"
            className={isLearning ? "h-7 w-7" : "h-6 w-6"}
          />
        </div>
      </TooltipTrigger>
      <TooltipContent side="right">
        <GateTooltipContent gate={gate} />
      </TooltipContent>
    </Tooltip>
  );
}

function GateListItem({
  gate,
  onDragStart,
  onDragEnd,
  selected = false,
  onGateSelect,
}: {
  gate: (typeof GATE_LIBRARY_UI)[0];
  onDragStart: (t: string) => void;
  onDragEnd?: () => void;
  selected?: boolean;
  onGateSelect?: (gateType: string | null) => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          draggable
          role="button"
          tabIndex={0}
          aria-label={`${gate.fullName} gate`}
          aria-pressed={selected}
          onClick={() => onGateSelect?.(selected ? null : gate.type)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onGateSelect?.(selected ? null : gate.type);
            }
          }}
          onDragStart={(e) => {
            e.dataTransfer.setData("text/plain", gate.type);
            e.dataTransfer.setData("gateType", gate.type);
            e.dataTransfer.effectAllowed = "copy";
            onDragStart(gate.type);
          }}
          onDragEnd={() => onDragEnd?.()}
          className={cn(
            "flex cursor-grab select-none items-center gap-2 rounded px-2 py-1.5 text-xs hover:bg-[var(--color-secondary)] active:cursor-grabbing",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]",
            selected && "bg-[var(--color-brand-subtle)] ring-1 ring-[var(--color-brand-border)]"
          )}
        >
          <span
            className={cn(
              "flex h-8 w-8 shrink-0 items-center justify-center",
              getGateColor(gate)
            )}
          >
            <GateSymbol gate={gate} variant="palette" className="h-5 w-5" />
          </span>
          <span className="truncate font-medium text-[var(--color-foreground)]">
            {gate.fullName}
          </span>
        </div>
      </TooltipTrigger>
      <TooltipContent side="right">
        <GateTooltipContent gate={gate} />
      </TooltipContent>
    </Tooltip>
  );
}
