import { Line } from 'react-chartjs-2';
import { Chart, LineElement, PointElement, LinearScale, CategoryScale, Legend, Tooltip } from 'chart.js';
Chart.register(LineElement, PointElement, LinearScale, CategoryScale, Legend, Tooltip);

type Series = { label: string; data: number[]; color?: string };

export default function ChartCard({ title, labels, series }: { title: string; labels: string[]; series: Series[] }) {
  const isTest = typeof process !== 'undefined' && (process as any).env && (process as any).env.VITEST;
  let canRenderCanvas = !isTest;
  if (!isTest && typeof window !== 'undefined' && typeof (HTMLCanvasElement as any) !== 'undefined') {
    try {
      const c = document.createElement('canvas');
      const ctx = (c as any).getContext && (c as any).getContext('2d');
      canRenderCanvas = !!ctx;
    } catch {
      canRenderCanvas = false;
    }
  }
  const data = {
    labels,
    datasets: series.map(s => {
      const color = s.color ?? '#93C5FD';
      const withAlpha = (hex: string, alpha: number) => {
        // support #RRGGBB only
        const r = parseInt(hex.slice(1,3), 16);
        const g = parseInt(hex.slice(3,5), 16);
        const b = parseInt(hex.slice(5,7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
      };
      return {
        label: s.label,
        data: s.data,
        tension: 0.3,
        fill: false,
        borderColor: color,
        backgroundColor: withAlpha(color, 0.25),
        pointRadius: 0,
        borderWidth: 2,
      };
    })
  };
  const options = {
    responsive: true,
    plugins: { legend: { labels: { color: '#e5e7eb' } }, tooltip: { enabled: true } },
    scales: {
      x: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
      y: { ticks: { color: '#9ca3af' }, grid: { color: '#1f2937' } },
    }
  } as const;

  return (
    <div className="card p-4">
      <h2 className="text-lg font-semibold mb-2">{title}</h2>
      {canRenderCanvas ? (
        <Line data={data as any} options={options as any} />
      ) : (
        <div className="text-xs text-gray-400">Chart disabled in test environment</div>
      )}
    </div>
  );
}
