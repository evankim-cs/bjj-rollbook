import { useEffect, useRef } from 'react'
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip } from 'chart.js'
import type { attendance } from '../data/analytics'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip)

export default function AttendanceChart({ points, period }: { points: ReturnType<typeof attendance>; period: 'week' | 'month' }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!canvas.current) return
    const data = points
    const max = Math.max(4, ...data.map(point => Math.max(point.gi, point.noGi)))
    const chart = new Chart(canvas.current, {
      type: 'bar',
      data: {
        labels: data.map(point => point.label),
        datasets: [
          { label: 'Gi', data: data.map(point => point.gi), backgroundColor: '#ff784e', borderRadius: { topLeft: 4, topRight: 4 }, maxBarThickness: 24 },
          { label: 'No-Gi', data: data.map(point => point.noGi), backgroundColor: '#63483f', borderRadius: { topLeft: 4, topRight: 4 }, maxBarThickness: 24 },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: { grid: { display: false }, border: { display: false }, ticks: { color: '#a39fa4', font: { family: 'DM Sans Variable', size: 11 }, maxRotation: 0 } },
          y: { beginAtZero: true, suggestedMax: max, border: { display: false, dash: [4, 4] }, grid: { color: '#303035', drawTicks: false }, ticks: { color: '#a39fa4', precision: 0, maxTicksLimit: 6, padding: 8 } },
        },
        plugins: { tooltip: { backgroundColor: '#262227', titleColor: '#fff', bodyColor: '#e5dfe3', padding: 9 } },
      },
    })
    return () => chart.destroy()
  }, [points])

  return <canvas ref={canvas} role="img" aria-label={`${period === 'week' ? 'Weekly' : 'Monthly'} attendance. ${points.map(point => `${point.label}: ${point.gi} Gi, ${point.noGi} No-Gi`).join('. ')}`} />
}
