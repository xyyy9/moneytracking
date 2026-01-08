import { useMemo } from 'react';
import { DollarSign, TrendingUp, BarChart2, Grid3X3, List } from 'lucide-react';
import { StackedCard } from './StackedCard';
import {
    MiniStatCards,
    MiniCumulativeChart,
    MiniPieChart,
    MiniBarChart,
    MiniHeatmap,
    MiniTransactions
} from './MiniPreviews';
import { theme } from '../lib/theme';

export function StackedCardContainer({
    expandedCards,
    onToggle,
    // Stats data
    totalIncome,
    totalExpense,
    // Chart data
    dailyData,
    pieData,
    monthlyData,
    // Transactions
    filteredTransactions,
    onUpdateTransaction,
    // Content components
    StatsContent,
    ChartsContent,
    MonthlyChartContent,
    HeatmapContent,
    TransactionsContent,
}) {
    // Card configuration
    const cards = useMemo(() => [
        {
            id: 'stats',
            title: 'Overview',
            icon: DollarSign,
            miniPreview: <MiniStatCards income={totalIncome} expense={totalExpense} />,
        },
        {
            id: 'charts',
            title: 'Spending Trends',
            icon: TrendingUp,
            miniPreview: <MiniCumulativeChart data={dailyData} />,
        },
        {
            id: 'monthly',
            title: 'Monthly Breakdown',
            icon: BarChart2,
            miniPreview: <MiniBarChart data={monthlyData} />,
        },
        {
            id: 'heatmap',
            title: 'Activity Calendar',
            icon: Grid3X3,
            miniPreview: <MiniHeatmap dailyData={dailyData} />,
        },
        {
            id: 'transactions',
            title: 'Transactions',
            icon: List,
            miniPreview: <MiniTransactions transactions={filteredTransactions} />,
        },
    ], [totalIncome, totalExpense, dailyData, monthlyData, filteredTransactions]);

    // Render content based on card id
    const renderContent = (cardId) => {
        switch (cardId) {
            case 'stats':
                return StatsContent;
            case 'charts':
                return ChartsContent;
            case 'monthly':
                return MonthlyChartContent;
            case 'heatmap':
                return HeatmapContent;
            case 'transactions':
                return TransactionsContent;
            default:
                return null;
        }
    };

    return (
        <div className="space-y-3">
            {cards.map((card, index) => (
                <StackedCard
                    key={card.id}
                    id={card.id}
                    title={card.title}
                    icon={card.icon}
                    miniPreview={card.miniPreview}
                    isExpanded={expandedCards.has(card.id)}
                    onToggle={onToggle}
                >
                    {renderContent(card.id)}
                </StackedCard>
            ))}
        </div>
    );
}

export default StackedCardContainer;
