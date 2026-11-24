'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

interface PlotlyChartProps {
  data: any[];
  layout?: Record<string, any>;
  config?: Record<string, any>;
  title?: string;
  className?: string;
  height?: number;
  onHover?: (eventData: any) => void;
  onClick?: (eventData: any) => void;
  exportFileName?: string;
}

export function PlotlyChart({
  data,
  layout = {},
  config = {},
  title,
  className = '',
  height = 450,
  onHover,
  onClick,
  exportFileName = 'threat_intelligence_plot'
}: PlotlyChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlotlyReady, setIsPlotlyReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load Plotly.js dynamically from CDN if not already loaded
  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ((window as any).Plotly) {
      setIsPlotlyReady(true);
      return;
    }

    const existingScript = document.getElementById('plotly-cdn-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => setIsPlotlyReady(true));
      return;
    }

    const script = document.createElement('script');
    script.id = 'plotly-cdn-script';
    script.src = 'https://cdn.plot.ly/plotly-2.35.2.min.js';
    script.async = true;
    script.onload = () => setIsPlotlyReady(true);
    script.onerror = () => setLoadError('Unable to load Plotly graphing engine. Please check internet connection.');
    document.head.appendChild(script);
  }, []);

  // Render chart
  const renderChart = useCallback(() => {
    if (!containerRef.current || !isPlotlyReady) return;
    const Plotly = (window as any).Plotly;
    if (!Plotly) return;

    const baseLayout = {
      autosize: true,
      height: height,
      margin: { t: title ? 50 : 25, r: 25, b: 50, l: 60, pad: 4 },
      paper_bgcolor: 'transparent',
      plot_bgcolor: '#0e1628',
      font: {
        family: 'Inter, system-ui, sans-serif',
        color: '#dae2fd',
        size: 12
      },
      title: title ? {
        text: title,
        font: { size: 14, color: '#adc6ff', family: 'Inter, sans-serif' },
        x: 0.05
      } : undefined,
      xaxis: {
        gridcolor: '#222a3d',
        zerolinecolor: '#424754',
        tickcolor: '#8c909f',
        color: '#dae2fd',
        linecolor: '#424754',
        ...layout.xaxis
      },
      yaxis: {
        gridcolor: '#222a3d',
        zerolinecolor: '#424754',
        tickcolor: '#8c909f',
        color: '#dae2fd',
        linecolor: '#424754',
        ...layout.yaxis
      },
      legend: {
        bgcolor: 'rgba(23, 31, 51, 0.85)',
        bordercolor: '#424754',
        borderwidth: 1,
        font: { color: '#dae2fd', size: 11 },
        ...layout.legend
      },
      hoverlabel: {
        bgcolor: '#131b2e',
        bordercolor: '#4d8eff',
        font: { color: '#ffffff', size: 12, family: 'Inter, monospace' }
      },
      ...layout
    };

    const baseConfig = {
      responsive: true,
      displayModeBar: true,
      modeBarButtonsToRemove: ['lasso2d', 'select2d'],
      displaylogo: false,
      toImageButtonOptions: {
        format: 'png',
        filename: exportFileName,
        height: 800,
        width: 1200,
        scale: 2
      },
      ...config
    };

    Plotly.react(containerRef.current, data, baseLayout, baseConfig);

    const elem = containerRef.current as any;
    if (onHover && elem.on) {
      elem.removeAllListeners?.('plotly_hover');
      elem.on('plotly_hover', onHover);
    }

    if (onClick && elem.on) {
      elem.removeAllListeners?.('plotly_click');
      elem.on('plotly_click', onClick);
    }
  }, [data, layout, config, title, height, isPlotlyReady, onHover, onClick, exportFileName]);

  useEffect(() => {
    renderChart();
  }, [renderChart]);

  // Window resize observer
  useEffect(() => {
    if (!containerRef.current || !isPlotlyReady) return;
    const Plotly = (window as any).Plotly;
    if (!Plotly) return;

    const ro = new ResizeObserver(() => {
      if (containerRef.current) {
        Plotly.Plots.resize(containerRef.current);
      }
    });

    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [isPlotlyReady]);

  // Export handlers
  const handleExport = (format: 'png' | 'svg' | 'json' | 'csv') => {
    if (!containerRef.current || !isPlotlyReady) return;
    const Plotly = (window as any).Plotly;
    if (!Plotly) return;

    if (format === 'png' || format === 'svg') {
      Plotly.downloadImage(containerRef.current, {
        format: format,
        filename: exportFileName,
        height: 900,
        width: 1300,
        scale: 2
      });
    } else if (format === 'json') {
      const jsonStr = JSON.stringify({ data, layout }, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exportFileName}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } else if (format === 'csv') {
      let csvContent = 'trace_name,x,y,text\n';
      data.forEach((trace) => {
        const xVals = trace.x || [];
        const yVals = trace.y || [];
        const tVals = trace.text || [];
        const name = trace.name || 'unnamed';
        for (let i = 0; i < xVals.length; i++) {
          const t = typeof tVals[i] === 'string' ? `"${tVals[i].replace(/"/g, '""')}"` : '';
          csvContent += `"${name}",${xVals[i]},${yVals[i]},${t}\n`;
        }
      });
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${exportFileName}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className={`card-panel overflow-hidden flex flex-col ${className}`}>
      {/* Header Bar with quick export options */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-outline-variant/40 bg-surface-container-low shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          <span className="text-xs font-semibold text-primary font-mono uppercase tracking-wider truncate">
            {title || 'INTERACTIVE PLOTLY CANVAS'}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => handleExport('png')}
            className="px-2 py-1 text-[11px] font-mono text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-colors flex items-center gap-1"
            title="Export High-Res PNG"
          >
            <span className="material-symbols-outlined text-[14px]">photo_camera</span>
            <span>PNG</span>
          </button>
          <button
            onClick={() => handleExport('svg')}
            className="px-2 py-1 text-[11px] font-mono text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-colors flex items-center gap-1"
            title="Export Vector SVG"
          >
            <span className="material-symbols-outlined text-[14px]">draw</span>
            <span>SVG</span>
          </button>
          <button
            onClick={() => handleExport('csv')}
            className="px-2 py-1 text-[11px] font-mono text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-colors flex items-center gap-1"
            title="Export Raw CSV Data"
          >
            <span className="material-symbols-outlined text-[14px]">table_chart</span>
            <span>CSV</span>
          </button>
          <button
            onClick={() => handleExport('json')}
            className="px-2 py-1 text-[11px] font-mono text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded transition-colors flex items-center gap-1"
            title="Export JSON Structure"
          >
            <span className="material-symbols-outlined text-[14px]">data_object</span>
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="relative w-full flex-1 min-h-[350px]">
        {loadError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-surface-container-low/90 z-20">
            <span className="material-symbols-outlined text-rose-400 text-3xl mb-2">warning</span>
            <p className="text-sm text-on-surface font-semibold mb-1">Visualization Notice</p>
            <p className="text-xs text-on-surface-variant max-w-md">{loadError}</p>
          </div>
        )}

        {!isPlotlyReady && !loadError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-surface-container-low/70 z-10">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
            <span className="text-xs font-mono text-on-surface-variant">Loading Plotly WebGL runtime...</span>
          </div>
        )}

        <div ref={containerRef} className="w-full h-full" style={{ minHeight: `${height}px` }} />
      </div>
    </div>
  );
}
