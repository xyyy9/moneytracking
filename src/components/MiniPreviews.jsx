import { theme } from '../lib/theme';

// Mini Stats Preview - Shows income/expense pills
export function MiniStatCards({ income, expense }) {
    const formatK = (val) => {
        if (val >= 1000) return `${(val / 1000).toFixed(1)}k`;
        return val.toFixed(0);
    };

    return (
        <div className="flex items-center gap-1.5">
            <span
                className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                style={{
                    color: theme.primary,
                    backgroundColor: `${theme.primary}15`
                }}
            >
                +${formatK(income)}
            </span>
            <span
                className="text-[10px] font-mono px-1.5 py-0.5 rounded"
                style={{
                    color: theme.accent,
                    backgroundColor: `${theme.accent}15`
                }}
            >
                -${formatK(expense)}
            </span>
        </div>
    );
}

// Mini Cumulative Chart - SVG Sparkline
export function MiniCumulativeChart({ data }) {
    if (!data || data.length < 2) {
        return <span className="text-[10px] text-slate-500">No data</span>;
    }

    const width = 60;
    const height = 20;
    const recentData = data.slice(-20);
    const values = recentData.map(d => d.cumulativeExpense || 0);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const range = max - min || 1;

    const points = values.map((val, i) => {
        const x = (i / (values.length - 1)) * width;
        const y = height - ((val - min) / range) * (height - 4) - 2;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(' ');

    return (
        <svg width={width} height={height} className="overflow-visible">
            <path
                d={points}
                fill="none"
                stroke={theme.chart.area}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

// Mini Pie Chart - Category color dots
export function MiniPieChart({ data, colors }) {
    if (!data || data.length === 0) {
        return <span className="text-[10px] text-slate-500">No data</span>;
    }

    const topThree = data.slice(0, 3);
    const COLORS = colors || theme.categoryPalette;

    return (
        <div className="flex items-center gap-1">
            {topThree.map((item, i) => (
                <div
                    key={i}
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    title={item.name}
                />
            ))}
            {data.length > 3 && (
                <span className="text-[10px] text-slate-500 ml-0.5">+{data.length - 3}</span>
            )}
        </div>
    );
}

// Mini Bar Chart - Tiny bar representation of last 4 months
export function MiniBarChart({ data }) {
    if (!data || data.length === 0) {
        return <span className="text-[10px] text-slate-500">No data</span>;
    }

    const recent = data.slice(-4);
    const maxVal = Math.max(...recent.flatMap(d => [d.Income || 0, d.Expense || 0])) || 1;

    return (
        <div className="flex items-end gap-0.5 h-4">
            {recent.map((d, i) => (
                <div key={i} className="flex gap-px">
                    <div
                        className="w-1 rounded-t"
                        style={{
                            height: `${Math.max(2, (d.Income / maxVal) * 16)}px`,
                            backgroundColor: `${theme.chart.income}90`
                        }}
                    />
                    <div
                        className="w-1 rounded-t"
                        style={{
                            height: `${Math.max(2, (d.Expense / maxVal) * 16)}px`,
                            backgroundColor: `${theme.chart.expense}90`
                        }}
                    />
                </div>
            ))}
        </div>
    );
}

// Mini Heatmap - Activity indicator dots for last 7 days
export function MiniHeatmap({ dailyData }) {
    if (!dailyData || dailyData.length === 0) {
        return <span className="text-[10px] text-slate-500">No data</span>;
    }

    const last7 = dailyData.slice(-7);
    const maxExpense = Math.max(...last7.map(d => d.expense || 0)) || 1;

    // Helper to convert hex to rgba
    const hexToRgba = (hex, alpha) => {
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    return (
        <div className="flex items-center gap-0.5">
            {last7.map((d, i) => {
                const intensity = (d.expense || 0) / maxExpense;
                return (
                    <div
                        key={i}
                        className="w-2 h-2 rounded-sm"
                        style={{
                            backgroundColor: intensity > 0
                                ? hexToRgba(theme.accent, 0.2 + intensity * 0.8)
                                : 'rgba(51, 65, 85, 0.5)'
                        }}
                    />
                );
            })}
        </div>
    );
}

// Mini Transactions - Count and preview
export function MiniTransactions({ transactions }) {
    if (!transactions || transactions.length === 0) {
        return <span className="text-[10px] text-slate-500">No transactions</span>;
    }

    const count = transactions.length;

    return (
        <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-slate-400 bg-slate-700/50 px-1.5 py-0.5 rounded">
                {count}
            </span>
            <span className="text-[10px] text-slate-500">
                {count === 1 ? 'item' : 'items'}
            </span>
        </div>
    );
}

export default {
    MiniStatCards,
    MiniCumulativeChart,
    MiniPieChart,
    MiniBarChart,
    MiniHeatmap,
    MiniTransactions,
};
