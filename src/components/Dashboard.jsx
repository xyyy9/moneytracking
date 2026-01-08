import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import ReactDOM from 'react-dom';
import { CATEGORY_OPTIONS } from '../lib/categories';
import { theme, tw } from '../lib/theme';
import { StackedCardContainer } from './StackedCardContainer';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend, AreaChart, Area } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { DollarSign, PieChart as PieIcon, Calendar, ArrowUpRight, ArrowDownLeft, Filter, ChevronLeft, ChevronRight, Settings, X, Check, Edit2, Grid3X3, List } from 'lucide-react';
import clsx from 'clsx';

const COLORS = theme.categoryPalette;

export function Dashboard({ transactions, onUpdateTransaction, onRenameAccount }) {
    const [timeRange, setTimeRange] = useState('all');
    const [selectedAccount, setSelectedAccount] = useState('all');
    const [viewCategories, setViewCategories] = useState(false); // Modal for all categories
    const [manageAccounts, setManageAccounts] = useState(false); // Modal for account management
    const [expandedCards, setExpandedCards] = useState(new Set()); // For mobile stacked cards

    // Toggle handler for stacked cards - allows multiple expanded
    const handleCardToggle = useCallback((cardId) => {
        setExpandedCards(prev => {
            const newSet = new Set(prev);
            if (newSet.has(cardId)) {
                newSet.delete(cardId);
            } else {
                newSet.add(cardId);
            }
            return newSet;
        });
    }, []);

    // Filter Logic
    const { filteredTransactions, accounts } = useMemo(() => {
        let uniqueAccounts = [...new Set(transactions.map(t => t.accountName || "Unknown Account"))].filter(Boolean);

        const now = new Date();
        const cutoff = new Date();

        switch (timeRange) {
            case '1m': cutoff.setMonth(now.getMonth() - 1); break;
            case '3m': cutoff.setMonth(now.getMonth() - 3); break;
            case '6m': cutoff.setMonth(now.getMonth() - 6); break;
            case '1y': cutoff.setFullYear(now.getFullYear() - 1); break;
            default: cutoff.setFullYear(1970); break;
        }

        const filtered = transactions.filter(t => {
            const d = new Date(t.date);
            const matchesTime = d >= cutoff && d <= now;
            const matchesAccount = selectedAccount === 'all' || (t.accountName || "Unknown Account") === selectedAccount;
            return matchesTime && matchesAccount;
        });

        return { filteredTransactions: filtered, accounts: uniqueAccounts };
    }, [transactions, timeRange, selectedAccount]);

    const { pieData, totalExpense, totalIncome } = useMemo(() => {
        const groups = {};
        let expense = 0;
        let income = 0;

        filteredTransactions.forEach(t => {
            const amount = parseFloat(t.amount);
            const cat = t.category || "Uncategorized";

            if (amount > 0) {
                if (cat.toLowerCase() !== 'transfer') {
                    groups[cat] = (groups[cat] || 0) + amount;
                    expense += amount;
                }
            } else {
                income += Math.abs(amount);
            }
        });

        const pData = Object.entries(groups)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value);

        return { pieData: pData, totalExpense: expense, totalIncome: income };
    }, [filteredTransactions]);

    // Separate memo for Monthly Data (Unfiltered by time, but filtered by account)
    const monthlyData = useMemo(() => {
        let relevantTransactions = transactions;
        if (selectedAccount !== 'all') {
            relevantTransactions = relevantTransactions.filter(t => (t.accountName || "Unknown Account") === selectedAccount);
        }

        const months = {};

        relevantTransactions.forEach(t => {
            // Parse date (YYYY-MM-DD)
            const date = new Date(t.date);
            if (isNaN(date.getTime())) return;

            // Format YYYY-MM
            const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

            if (!months[key]) months[key] = { month: key, Income: 0, Expense: 0 };

            const amount = parseFloat(t.amount);
            if (amount > 0) {
                if (t.category?.toLowerCase() !== 'transfer') {
                    months[key].Expense += amount;
                }
            } else {
                months[key].Income += Math.abs(amount);
            }
        });

        return Object.values(months).sort((a, b) => a.month.localeCompare(b.month));
    }, [transactions, selectedAccount]);

    // Daily Data Aggregation for Calendar and Cumulative Chart
    const dailyData = useMemo(() => {
        const daily = {};
        let cumulativeExpense = 0;

        // precise sorting needed for cumulative
        const sorted = [...filteredTransactions].sort((a, b) => new Date(a.date) - new Date(b.date));

        sorted.forEach(t => {
            const date = t.date; // YYYY-MM-DD
            if (!daily[date]) daily[date] = { date, expense: 0, income: 0, transactions: [] };

            const amount = parseFloat(t.amount);
            if (amount > 0 && t.category?.toLowerCase() !== 'transfer') {
                daily[date].expense += amount;
            } else if (amount < 0) {
                daily[date].income += Math.abs(amount);
            }
            daily[date].transactions.push(t);
        });

        // Create array for charts
        return Object.values(daily).map(day => {
            cumulativeExpense += day.expense;
            return {
                ...day,
                cumulativeExpense
            };
        });
    }, [filteredTransactions]);

    return (
        <div className="w-full max-w-6xl mx-auto space-y-8 animate-in fade-in duration-700">

            {/* Controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-800/30 p-2 rounded-2xl border border-slate-700/30">
                <div className="flex items-center gap-6 px-3">
                    <div className="flex items-center gap-2">
                        <Filter size={18} className="text-slate-400" />
                        <span className="text-sm font-medium text-slate-300">Filters:</span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    {/* Account Filter */}
                    <div className="relative">
                        <select
                            value={selectedAccount}
                            onChange={(e) => setSelectedAccount(e.target.value)}
                            className="bg-slate-900/50 text-slate-300 text-sm font-medium pl-4 pr-8 py-1.5 rounded-xl border border-slate-700/50 outline-none focus:border-slate-500/50 appearance-none cursor-pointer"
                        >
                            <option value="all">All Accounts</option>
                            {accounts.map(acc => (
                                <option key={acc} value={acc}>{acc}</option>
                            ))}
                        </select>
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                            <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                        </div>
                    </div>

                    {/* Manage Accounts Button */}
                    <button
                        onClick={() => setManageAccounts(true)}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-700 hover:bg-slate-600 text-slate-200 transition-colors"
                    >
                        <Settings size={14} />
                        Manage Accounts
                    </button>

                    {/* Time Range */}
                    <div className="flex items-center gap-1 bg-slate-900/50 p-1 rounded-xl">
                        {[
                            { id: '1m', label: '1M' },
                            { id: '3m', label: '3M' },
                            { id: '6m', label: '6M' },
                            { id: '1y', label: '1Y' },
                            { id: 'all', label: 'ALL' },
                        ].map(range => (
                            <button
                                key={range.id}
                                onClick={() => setTimeRange(range.id)}
                                className={clsx(
                                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                                    timeRange === range.id
                                        ? "bg-slate-600 text-white shadow-lg shadow-slate-500/20"
                                        : "text-slate-400 hover:text-white hover:bg-white/5"
                                )}
                            >
                                {range.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Mobile: Stacked Cards View */}
            <div className="md:hidden">
                <StackedCardContainer
                    expandedCards={expandedCards}
                    onToggle={handleCardToggle}
                    totalIncome={totalIncome}
                    totalExpense={totalExpense}
                    dailyData={dailyData}
                    pieData={pieData}
                    monthlyData={monthlyData}
                    filteredTransactions={filteredTransactions}
                    onUpdateTransaction={onUpdateTransaction}
                    StatsContent={
                        <div className="grid grid-cols-3 gap-2">
                            <div className="bg-slate-900/50 rounded-xl p-3 text-center">
                                <div className="text-[10px] text-slate-500 uppercase mb-1">Income</div>
                                <div className={`text-sm font-bold ${tw.income}`}>${totalIncome.toFixed(0)}</div>
                            </div>
                            <div className="bg-slate-900/50 rounded-xl p-3 text-center">
                                <div className="text-[10px] text-slate-500 uppercase mb-1">Spent</div>
                                <div className={`text-sm font-bold ${tw.expense}`}>${totalExpense.toFixed(0)}</div>
                            </div>
                            <div className="bg-slate-900/50 rounded-xl p-3 text-center">
                                <div className="text-[10px] text-slate-500 uppercase mb-1">Net</div>
                                <div className={`text-sm font-bold ${totalIncome - totalExpense >= 0 ? tw.income : tw.expense}`}>
                                    {totalIncome - totalExpense >= 0 ? '+' : ''}${(totalIncome - totalExpense).toFixed(0)}
                                </div>
                            </div>
                        </div>
                    }
                    ChartsContent={
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-sm font-semibold text-slate-300 mb-3">Cumulative Spending</h4>
                                <div className="h-[200px]">
                                    <CumulativeChart data={dailyData} />
                                </div>
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <h4 className="text-sm font-semibold text-slate-300">By Category</h4>
                                    <button
                                        onClick={() => setViewCategories(true)}
                                        className="text-[10px] text-slate-400 hover:text-white transition-colors"
                                    >
                                        View All
                                    </button>
                                </div>
                                <div
                                    className="h-[200px] relative cursor-pointer"
                                    onClick={() => setViewCategories(true)}
                                >
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={pieData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={50}
                                                outerRadius={70}
                                                paddingAngle={5}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {pieData.map((entry, index) => (
                                                    <Cell key={`cell-m-${index}`} fill={COLORS[index % COLORS.length]} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{ backgroundColor: theme.bg.secondary, borderColor: theme.chart.grid, borderRadius: '12px' }}
                                                itemStyle={{ color: '#fff' }}
                                                formatter={(value) => `$${value.toFixed(2)}`}
                                                wrapperStyle={{ zIndex: 100 }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                                        <div className="text-center">
                                            <span className="text-[10px] text-slate-400 uppercase">Total</span>
                                            <div className="text-lg font-bold text-white">${totalExpense.toFixed(0)}</div>
                                        </div>
                                    </div>
                                </div>
                                <div className="mt-3 flex flex-wrap gap-2 justify-center">
                                    {pieData.slice(0, 6).map((item, index) => (
                                        <div key={item.name} className="flex items-center gap-1.5 text-[10px]">
                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                            <span className="text-slate-400">{item.name}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    }
                    MonthlyChartContent={
                        <div>
                            <div className="overflow-x-auto custom-scrollbar -mx-3 px-3">
                                <div className="h-[200px]" style={{ minWidth: `${Math.max(300, monthlyData.length * 60)}px` }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }} barSize={16} barGap={4}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={theme.chart.grid} vertical={false} />
                                            <XAxis dataKey="month" stroke={theme.chart.axis} fontSize={10} tickLine={false} axisLine={false} />
                                            <YAxis stroke={theme.chart.axis} tickFormatter={(val) => `$${val}`} fontSize={9} tickLine={false} axisLine={false} width={40} />
                                            <Tooltip
                                                contentStyle={{ backgroundColor: theme.bg.secondary, borderColor: theme.chart.grid, borderRadius: '8px', fontSize: '12px' }}
                                                itemStyle={{ color: '#fff' }}
                                                formatter={(value) => `$${value.toFixed(2)}`}
                                            />
                                            <Bar dataKey="Income" fill={theme.chart.income} radius={[3, 3, 0, 0]} />
                                            <Bar dataKey="Expense" fill={theme.chart.expense} radius={[3, 3, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                            <div className="flex items-center justify-center gap-4 mt-2 pt-2 border-t border-slate-700/30">
                                <div className="flex items-center gap-1.5">
                                    <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: theme.chart.income }} />
                                    <span className="text-[10px] text-slate-400">Income</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: theme.chart.expense }} />
                                    <span className="text-[10px] text-slate-400">Expense</span>
                                </div>
                            </div>
                        </div>
                    }
                    HeatmapContent={
                        <FinancialHeatmap dailyData={dailyData} embedded />
                    }
                    TransactionsContent={
                        <TransactionsList
                            transactions={filteredTransactions}
                            onUpdateTransaction={onUpdateTransaction}
                            embedded
                        />
                    }
                />
            </div>

            {/* Desktop: Original Grid Layout */}
            <div className="hidden md:block space-y-8">
                {/* Stats Overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <StatCard
                        label="Total Income"
                        value={`$${totalIncome.toFixed(2)}`}
                        icon={DollarSign}
                        color={tw.income}
                        bg={tw.incomeBg}
                    />
                    <StatCard
                        label="Total Spent"
                        value={`$${totalExpense.toFixed(2)}`}
                        icon={DollarSign}
                        color={tw.expense}
                        bg={tw.expenseBg}
                    />
                    <StatCard
                        label="Net Balance"
                        value={`$${(totalIncome - totalExpense).toFixed(2)}`}
                        icon={Calendar}
                        color={totalIncome - totalExpense >= 0 ? tw.info : "text-orange-400"}
                        bg={totalIncome - totalExpense >= 0 ? tw.infoBg : "bg-orange-500/10"}
                    />
                </div>

                {/* Cumulative Expense Chart + Pie Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="lg:col-span-2 bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6"
                >
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-bold text-white">Cumulative Spending Trend</h3>
                        <div className="text-xs font-mono text-slate-400 bg-slate-900/50 px-2 py-1 rounded">
                            Total: ${dailyData[dailyData.length - 1]?.cumulativeExpense.toFixed(2) || '0.00'}
                        </div>
                    </div>

                    <div className="h-[300px] w-full">
                        <CumulativeChart data={dailyData} />
                    </div>
                </motion.div>

                {/* Category Pie Chart */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6 flex flex-col"
                >
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-xl font-bold text-white">Categories</h3>
                        <button
                            onClick={() => setViewCategories(true)}
                            className="p-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-300 transition-colors"
                            title="View All Categories"
                        >
                            <List size={16} />
                        </button>
                    </div>

                    <div className="flex-1 min-h-[250px] relative">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                    stroke="none"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ backgroundColor: theme.bg.secondary, borderColor: theme.chart.grid, borderRadius: '12px' }}
                                    itemStyle={{ color: '#fff' }}
                                    formatter={(value) => `$${value.toFixed(2)}`}
                                    wrapperStyle={{ zIndex: 100 }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                            <div className="text-center">
                                <span className="text-xs text-slate-400 uppercase tracking-widest">Total</span>
                                <div className="text-xl font-bold text-white">${totalExpense.toFixed(0)}</div>
                            </div>
                        </div>
                    </div>
                    {/* Legend */}
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 justify-center max-h-[100px] overflow-y-auto custom-scrollbar">
                        {pieData.map((item, index) => (
                            <div key={item.name} className="flex items-center gap-2 text-xs">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                                <span className="text-slate-300">{item.name}</span>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </div>

            {/* Monthly Bar Chart */}
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-4 sm:p-6 flex flex-col"
            >
                <h3 className="text-lg sm:text-xl font-bold text-white mb-4 sm:mb-6">Monthly Income vs Expense</h3>
                <div className="flex-1 w-full overflow-x-auto custom-scrollbar">
                    <div className="h-[250px] sm:h-[300px]" style={{ minWidth: `${Math.max(400, monthlyData.length * 80)}px` }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={monthlyData}
                                margin={{ top: 20, right: 20, left: 0, bottom: 5 }}
                                barSize={24}
                                barGap={8}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke={theme.chart.grid} vertical={false} />
                                <XAxis
                                    dataKey="month"
                                    stroke={theme.chart.axis}
                                    fontSize={11}
                                    tickLine={false}
                                    axisLine={false}
                                />
                                <YAxis
                                    stroke={theme.chart.axis}
                                    tickFormatter={(val) => `$${val}`}
                                    fontSize={10}
                                    tickLine={false}
                                    axisLine={false}
                                    width={45}
                                />
                                <Tooltip
                                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                                    contentStyle={{ backgroundColor: theme.bg.secondary, borderColor: theme.chart.grid, borderRadius: '12px' }}
                                    itemStyle={{ color: '#fff' }}
                                    formatter={(value) => `$${value.toFixed(2)}`}
                                />
                                <Bar dataKey="Income" fill={theme.chart.income} radius={[4, 4, 0, 0]} label={{ position: 'top', fill: theme.chart.income, fontSize: 9, formatter: (val) => val > 0 ? `$${val.toFixed(0)}` : '' }} />
                                <Bar dataKey="Expense" fill={theme.chart.expense} radius={[4, 4, 0, 0]} label={{ position: 'top', fill: theme.chart.expense, fontSize: 9, formatter: (val) => val > 0 ? `$${val.toFixed(0)}` : '' }} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                {/* Fixed Legend */}
                <div className="flex items-center justify-center gap-6 pt-4 border-t border-slate-700/50 mt-4">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: theme.chart.income }} />
                        <span className="text-xs text-slate-400">Income</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: theme.chart.expense }} />
                        <span className="text-xs text-slate-400">Expense</span>
                    </div>
                </div>
            </motion.div>

                {/* Calendar View (Heatmap) */}
                <FinancialHeatmap dailyData={dailyData} />

                {/* Transactions List */}
                <TransactionsList
                    transactions={filteredTransactions}
                    onUpdateTransaction={onUpdateTransaction}
                />
            </div>

            {/* Modals */}
            <CategoryModal
                isOpen={viewCategories}
                onClose={() => setViewCategories(false)}
                data={pieData}
            />

            <AccountManagerModal
                isOpen={manageAccounts}
                onClose={() => setManageAccounts(false)}
                accounts={accounts}
                onRename={onRenameAccount}
            />
        </div>
    );
}

// --- Sub Components ---

function TransactionsList({ transactions, onUpdateTransaction, embedded = false }) {
    const [selectedMonth, setSelectedMonth] = useState('all');

    // Get unique months from transactions
    const months = useMemo(() => {
        const monthSet = new Set();
        transactions.forEach(t => {
            if (t.date) {
                const d = new Date(t.date);
                if (!isNaN(d.getTime())) {
                    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                    monthSet.add(key);
                }
            }
        });
        return Array.from(monthSet).sort().reverse();
    }, [transactions]);

    // Filter transactions by selected month
    const displayedTransactions = useMemo(() => {
        if (selectedMonth === 'all') return transactions;
        return transactions.filter(t => {
            if (!t.date) return false;
            const d = new Date(t.date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            return key === selectedMonth;
        });
    }, [transactions, selectedMonth]);

    // Calculate monthly total
    const monthlyTotal = useMemo(() => {
        let expense = 0;
        let income = 0;
        displayedTransactions.forEach(t => {
            const amount = parseFloat(t.amount);
            if (amount > 0 && t.category?.toLowerCase() !== 'transfer') {
                expense += amount;
            } else if (amount < 0) {
                income += Math.abs(amount);
            }
        });
        return { expense, income };
    }, [displayedTransactions]);

    const formatMonthLabel = (monthKey) => {
        const [year, month] = monthKey.split('-');
        const date = new Date(year, parseInt(month) - 1);
        return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className={embedded ? "" : "bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-4 sm:p-6"}
        >
            {/* Header */}
            <div className={`flex items-center justify-between gap-3 ${embedded ? 'mb-3' : 'mb-4 sm:mb-6'}`}>
                {!embedded && <h3 className="text-lg sm:text-xl font-bold text-white">Transactions</h3>}
                <div className="relative">
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(e.target.value)}
                        className="bg-slate-900/50 text-slate-300 text-xs sm:text-sm font-medium pl-2 sm:pl-3 pr-6 sm:pr-8 py-1.5 rounded-lg sm:rounded-xl border border-slate-700/50 outline-none focus:border-slate-500/50 appearance-none cursor-pointer"
                    >
                        <option value="all">All</option>
                        {months.map(m => (
                            <option key={m} value={m}>{formatMonthLabel(m)}</option>
                        ))}
                    </select>
                    <div className="absolute right-1.5 sm:right-2.5 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg className="w-3 h-3 sm:w-4 sm:h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                </div>
            </div>

            {/* Monthly Summary */}
            {selectedMonth !== 'all' && (
                <div className="flex items-center justify-center gap-4 sm:gap-6 mb-4 py-2 px-3 bg-slate-900/30 rounded-xl text-xs sm:text-sm">
                    <div className="text-center">
                        <div className="text-slate-500 text-[10px] sm:text-xs uppercase">Income</div>
                        <div className={clsx(tw.income, "font-semibold")}>${monthlyTotal.income.toFixed(0)}</div>
                    </div>
                    <div className="w-px h-6 bg-slate-700" />
                    <div className="text-center">
                        <div className="text-slate-500 text-[10px] sm:text-xs uppercase">Expense</div>
                        <div className={clsx(tw.expense, "font-semibold")}>${monthlyTotal.expense.toFixed(0)}</div>
                    </div>
                    <div className="w-px h-6 bg-slate-700" />
                    <div className="text-center">
                        <div className="text-slate-500 text-[10px] sm:text-xs uppercase">Net</div>
                        <div className={clsx(
                            "font-semibold",
                            monthlyTotal.income - monthlyTotal.expense >= 0 ? tw.income : tw.expense
                        )}>
                            {monthlyTotal.income - monthlyTotal.expense >= 0 ? '+' : '-'}${Math.abs(monthlyTotal.income - monthlyTotal.expense).toFixed(0)}
                        </div>
                    </div>
                </div>
            )}

            <div className="space-y-1.5 sm:space-y-2 max-h-[60vh] overflow-y-auto custom-scrollbar">
                {displayedTransactions.map((t, idx) => (
                    <TransactionItem
                        key={t.id || idx}
                        transaction={t}
                        onUpdate={onUpdateTransaction}
                    />
                ))}
                {displayedTransactions.length === 0 && (
                    <div className="text-center py-10 text-slate-500">No transactions found.</div>
                )}
            </div>
            {displayedTransactions.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-700/50 text-sm text-slate-500 text-center">
                    Showing {displayedTransactions.length} transaction{displayedTransactions.length !== 1 ? 's' : ''}
                </div>
            )}
        </motion.div>
    );
}

function TransactionItem({ transaction: t, onUpdate }) {
    const [showModal, setShowModal] = useState(false);

    const amount = parseFloat(t.amount);
    const isExpense = amount > 0;

    // Shorten account name for mobile
    const shortAccountName = (name) => {
        if (!name) return '';
        // Take first word or abbreviate
        const words = name.split(' ');
        if (words.length === 1) return name;
        if (name.length <= 12) return name;
        return words.map(w => w[0]).join('').toUpperCase();
    };

    return (
        <>
            <div
                onClick={() => setShowModal(true)}
                className="p-3 sm:p-4 rounded-xl bg-slate-900/50 border border-slate-800/50 hover:border-slate-700 transition-all cursor-pointer"
            >
                {/* Mobile Layout */}
                <div className="flex sm:hidden items-start gap-3">
                    <div className={clsx(
                        "p-2 rounded-lg shrink-0 mt-0.5",
                        isExpense ? `${tw.expenseBg} ${tw.expense}` : `${tw.incomeBg} ${tw.income}`
                    )}>
                        {isExpense ? <ArrowUpRight size={16} /> : <ArrowDownLeft size={16} />}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                            <h4 className="font-medium text-slate-200 text-sm truncate">{t.description}</h4>
                            <span className={clsx(
                                "font-bold text-sm shrink-0",
                                isExpense ? "text-slate-200" : tw.income
                            )}>
                                {isExpense ? `-$${amount.toFixed(2)}` : `+$${Math.abs(amount).toFixed(2)}`}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
                            <span>{t.date}</span>
                            <span className="text-slate-600">•</span>
                            <span className="text-slate-400">{t.category || "Uncategorized"}</span>
                            {t.accountName && (
                                <>
                                    <span className="text-slate-600">•</span>
                                    <span className={clsx(
                                        "px-1 py-0.5 rounded text-[9px] uppercase font-semibold",
                                        (t.type || '').toLowerCase().includes("credit")
                                            ? "bg-purple-500/20 text-purple-400"
                                            : "bg-teal-500/20 text-teal-400"
                                    )}>
                                        {shortAccountName(t.accountName)}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Desktop Layout */}
                <div className="hidden sm:flex items-center justify-between">
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className={clsx(
                            "p-3 rounded-xl shrink-0",
                            isExpense ? `${tw.expenseBg} ${tw.expense}` : `${tw.incomeBg} ${tw.income}`
                        )}>
                            {isExpense ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-slate-200 truncate" title={t.description}>{t.description}</h4>
                            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                <span>{t.date}</span>
                                <span className="w-1 h-1 bg-slate-600 rounded-full" />
                                <div className="flex items-center gap-1">
                                    <span className={clsx("text-slate-400", t.category ? "" : "italic text-slate-600")}>
                                        {t.category || "Uncategorized"}
                                    </span>
                                    <Edit2 size={10} className="text-slate-500" />
                                </div>
                                {t.accountName && (
                                    <>
                                        <span className="w-1 h-1 bg-slate-600 rounded-full" />
                                        <span className={clsx(
                                            "px-1.5 py-0.5 rounded text-[10px] uppercase tracking-wider font-semibold border truncate max-w-[150px]",
                                            (t.type || '').toLowerCase().includes("credit")
                                                ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
                                                : "bg-teal-500/10 text-teal-400 border-teal-500/20"
                                        )} title={t.accountName}>
                                            {t.accountName}
                                        </span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className={clsx(
                        "font-bold text-lg shrink-0 ml-4",
                        isExpense ? "text-slate-200" : tw.income
                    )}>
                        {isExpense ? `-$${amount.toFixed(2)}` : `+$${Math.abs(amount).toFixed(2)}`}
                    </div>
                </div>
            </div>

            <TransactionEditModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                transaction={t}
                onUpdate={onUpdate}
            />
        </>
    )
}

function TransactionEditModal({ isOpen, onClose, transaction, onUpdate }) {
    const [selectedCategory, setSelectedCategory] = useState(transaction.category || 'Uncategorized');
    const [customCategory, setCustomCategory] = useState('');
    const [showCustomInput, setShowCustomInput] = useState(false);

    if (!isOpen) return null;

    const handleSave = () => {
        const finalCategory = showCustomInput && customCategory.trim() ? customCategory.trim() : selectedCategory;
        onUpdate(transaction.id, 'category', finalCategory);
        onClose();
    };

    const handleCustomSubmit = () => {
        if (customCategory.trim()) {
            setSelectedCategory(customCategory.trim());
            setShowCustomInput(false);
        }
    };

    // Use portal to render at document body level
    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in" onClick={onClose}>
            <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl w-full sm:w-auto sm:min-w-[360px] max-h-[calc(100vh-1rem)] sm:max-h-[calc(100vh-2rem)] overflow-hidden shadow-2xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-3 sm:p-4 border-b border-slate-800 flex justify-between items-center shrink-0">
                    <h3 className="font-bold text-white text-sm sm:text-base">Edit Transaction</h3>
                    <button onClick={onClose}><X size={18} className="text-slate-400 hover:text-white" /></button>
                </div>

                {/* Transaction Info */}
                <div className="px-3 py-2 sm:p-4 border-b border-slate-800/50 bg-slate-950/30 shrink-0">
                    <div className="text-slate-200 font-medium text-sm truncate" title={transaction.description}>{transaction.description}</div>
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-400 mt-0.5">
                        <span>{transaction.date}</span>
                        <span className={clsx(
                            "font-semibold",
                            parseFloat(transaction.amount) > 0 ? tw.expense : tw.income
                        )}>
                            {parseFloat(transaction.amount) > 0
                                ? `-$${parseFloat(transaction.amount).toFixed(2)}`
                                : `+$${Math.abs(transaction.amount).toFixed(2)}`}
                        </span>
                    </div>
                </div>

                {/* Category Selection */}
                <div className="p-3 sm:p-4 flex-1 overflow-hidden flex flex-col min-h-0">
                    <div className="flex items-center justify-between mb-2 shrink-0">
                        <div className="text-xs sm:text-sm font-medium text-slate-300">Select Category</div>
                        <button
                            onClick={() => setShowCustomInput(!showCustomInput)}
                            className={clsx("text-xs transition-colors", tw.info, "hover:opacity-80")}
                        >
                            {showCustomInput ? 'Choose from list' : '+ Custom'}
                        </button>
                    </div>

                    {showCustomInput ? (
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={customCategory}
                                onChange={(e) => setCustomCategory(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleCustomSubmit()}
                                placeholder="Enter custom category..."
                                className="flex-1 bg-slate-800 text-white text-sm px-3 py-2 rounded-lg border border-slate-700 focus:border-slate-500 outline-none min-w-0"
                                autoFocus
                            />
                            <button
                                onClick={handleCustomSubmit}
                                className={clsx("px-3 py-2 rounded-lg text-sm transition-colors shrink-0", tw.btnPrimary)}
                            >
                                Add
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 overflow-y-auto custom-scrollbar flex-1 min-h-0">
                            {CATEGORY_OPTIONS.map((cat) => (
                                <button
                                    key={cat}
                                    onClick={() => setSelectedCategory(cat)}
                                    className={clsx(
                                        "px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-all text-left truncate shrink-0",
                                        selectedCategory === cat
                                            ? "bg-slate-600 text-white shadow-lg shadow-slate-500/20"
                                            : "bg-slate-800/50 text-slate-300 hover:bg-slate-700 border border-slate-700/50"
                                    )}
                                    title={cat}
                                >
                                    {cat}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="p-3 sm:p-4 border-t border-slate-800 flex justify-end gap-2 sm:gap-3 shrink-0">
                    <button
                        onClick={onClose}
                        className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className={clsx("px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5", tw.btnPrimary)}
                    >
                        <Check size={14} />
                        Save
                    </button>
                </div>
            </motion.div>
        </div>,
        document.body
    );
}


function FinancialHeatmap({ dailyData, embedded = false }) {
    const [mode, setMode] = useState('expense'); // 'income' | 'expense' | 'all'
    const [tooltip, setTooltip] = useState(null);
    const containerRef = useRef(null);
    const scrollRef = useRef(null);

    // Scroll to right (latest data) on mount
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
        }
    }, [dailyData]);

    // Find min and max date
    const dates = dailyData.map(d => new Date(d.date));
    const minDate = dates.length ? new Date(Math.min(...dates)) : new Date(new Date().getFullYear(), 0, 1);
    const maxDate = dates.length ? new Date(Math.max(...dates)) : new Date();

    // Normalize to start of week (Sunday)
    const startDate = new Date(minDate);
    startDate.setDate(startDate.getDate() - startDate.getDay());

    // Normalize to end of week (Saturday)
    const endDate = new Date(maxDate);
    endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));

    const weeks = [];
    let current = new Date(startDate);

    // Map data for fast access
    const dataMap = useMemo(() => {
        const map = {};
        dailyData.forEach(d => map[d.date] = d);
        return map;
    }, [dailyData]);

    while (current <= endDate) {
        const week = [];
        for (let i = 0; i < 7; i++) {
            week.push(new Date(current));
            current.setDate(current.getDate() + 1);
        }
        weeks.push(week);
    }

    // Calculate month labels with their positions
    const monthLabels = useMemo(() => {
        const labels = [];
        let lastMonth = -1;
        weeks.forEach((week, wIdx) => {
            const firstDayOfWeek = week[0];
            const month = firstDayOfWeek.getMonth();
            if (month !== lastMonth) {
                labels.push({
                    month: firstDayOfWeek.toLocaleString('en-US', { month: 'short' }),
                    weekIndex: wIdx
                });
                lastMonth = month;
            }
        });
        return labels;
    }, [weeks]);

    // Helper to get color intensity - returns inline style object
    const getCellStyle = (date) => {
        const key = date.toISOString().split('T')[0];
        const dayData = dataMap[key];

        // Default empty cell style
        if (!dayData) {
            return {
                backgroundColor: 'rgba(15, 23, 42, 0.4)',
                borderColor: 'rgba(30, 41, 59, 0.3)'
            };
        }

        let val = 0;
        if (mode === 'expense') val = dayData.expense;
        else if (mode === 'income') val = dayData.income;
        else val = dayData.expense + dayData.income;

        if (val === 0) {
            return {
                backgroundColor: 'rgba(15, 23, 42, 0.4)',
                borderColor: 'rgba(30, 41, 59, 0.3)'
            };
        }

        // Use theme colors with varying opacity based on value
        const baseColor = mode === 'expense' ? theme.accent : theme.primary;

        if (val < 50) {
            return {
                backgroundColor: `${baseColor}33`, // 20% opacity
                borderColor: `${baseColor}4D` // 30% opacity
            };
        }
        if (val < 150) {
            return {
                backgroundColor: `${baseColor}66`, // 40% opacity
                borderColor: `${baseColor}80` // 50% opacity
            };
        }
        if (val < 300) {
            return {
                backgroundColor: `${baseColor}99`, // 60% opacity
                borderColor: `${baseColor}B3` // 70% opacity
            };
        }
        return {
            backgroundColor: baseColor,
            borderColor: baseColor
        };
    };

    const handleCellClick = (e, day) => {
        const key = day.toISOString().split('T')[0];
        const dayData = dataMap[key];
        const amount = dayData ? (mode === 'expense' ? dayData.expense : dayData.income) : 0;

        const cellRect = e.currentTarget.getBoundingClientRect();
        const containerRect = containerRef.current?.getBoundingClientRect();
        if (!containerRect) return;

        const tooltipWidth = 110;
        const tooltipHeight = 44;
        const gap = 6;

        // Calculate position relative to container
        const cellCenterX = cellRect.left + cellRect.width / 2 - containerRect.left;
        const cellCenterY = cellRect.top + cellRect.height / 2 - containerRect.top;
        const cellRight = cellRect.right - containerRect.left;
        const cellLeft = cellRect.left - containerRect.left;
        const cellTop = cellRect.top - containerRect.top;
        const cellBottom = cellRect.bottom - containerRect.top;

        let x, y, position;

        // Determine horizontal position
        const spaceRight = containerRect.width - cellRight;
        const spaceLeft = cellLeft;

        // Determine vertical position
        const spaceTop = cellTop;
        const spaceBottom = containerRect.height - cellBottom;

        // Prefer showing above, then below, then left/right
        if (spaceTop >= tooltipHeight + gap) {
            // Show above
            y = cellTop - gap;
            if (spaceRight >= tooltipWidth / 2 && spaceLeft >= tooltipWidth / 2) {
                x = cellCenterX;
                position = 'top';
            } else if (spaceRight < tooltipWidth / 2) {
                x = cellRight;
                position = 'top-right';
            } else {
                x = cellLeft;
                position = 'top-left';
            }
        } else if (spaceBottom >= tooltipHeight + gap) {
            // Show below
            y = cellBottom + gap;
            if (spaceRight >= tooltipWidth / 2 && spaceLeft >= tooltipWidth / 2) {
                x = cellCenterX;
                position = 'bottom';
            } else if (spaceRight < tooltipWidth / 2) {
                x = cellRight;
                position = 'bottom-right';
            } else {
                x = cellLeft;
                position = 'bottom-left';
            }
        } else if (spaceLeft >= tooltipWidth + gap) {
            // Show left
            x = cellLeft - gap;
            y = cellCenterY;
            position = 'left';
        } else {
            // Show right
            x = cellRight + gap;
            y = cellCenterY;
            position = 'right';
        }

        setTooltip({ date: key, amount, x, y, position });
    };

    const formatDate = (dateStr) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const getTooltipTransform = (position) => {
        switch (position) {
            case 'top': return 'translate(-50%, -100%)';
            case 'top-right': return 'translate(-100%, -100%)';
            case 'top-left': return 'translate(0%, -100%)';
            case 'bottom': return 'translate(-50%, 0%)';
            case 'bottom-right': return 'translate(-100%, 0%)';
            case 'bottom-left': return 'translate(0%, 0%)';
            case 'left': return 'translate(-100%, -50%)';
            case 'right': return 'translate(0%, -50%)';
            default: return 'translate(-50%, -100%)';
        }
    };

    return (
        <motion.div
            ref={containerRef}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={embedded ? "relative overflow-hidden" : "bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-6 relative overflow-hidden"}
        >
            <div className={`flex items-center justify-between ${embedded ? 'mb-4' : 'mb-6'}`}>
                {!embedded && (
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <Grid3X3 size={20} className={tw.info} />
                        Activity Heatmap
                    </h3>
                )}

                <div className="flex bg-slate-900/50 p-1 rounded-xl">
                    {['Income', 'Expense'].map(m => (
                        <button
                            key={m}
                            onClick={() => setMode(m.toLowerCase())}
                            className={clsx(
                                "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                                mode === m.toLowerCase()
                                    ? `bg-[${theme.primary}] text-white shadow`
                                    : "text-slate-400 hover:text-white"
                            )}
                        >
                            {m}
                        </button>
                    ))}
                </div>
            </div>

            <div className="flex" onClick={() => setTooltip(null)}>
                {/* Fixed Day Labels */}
                <div className="shrink-0 pr-2">
                    <div className="h-4 mb-1" /> {/* Spacer for month row */}
                    <div className="grid grid-rows-7 gap-1 text-[10px] text-slate-500">
                        <span className="h-3 flex items-center">Sun</span>
                        <span className="h-3 flex items-center">Mon</span>
                        <span className="h-3 flex items-center">Tue</span>
                        <span className="h-3 flex items-center">Wed</span>
                        <span className="h-3 flex items-center">Thu</span>
                        <span className="h-3 flex items-center">Fri</span>
                        <span className="h-3 flex items-center">Sat</span>
                    </div>
                </div>

                {/* Scrollable Grid */}
                <div ref={scrollRef} className="overflow-x-auto pb-2 custom-scrollbar flex-1">
                    {/* Month Labels Row */}
                    <div className="flex gap-1 mb-1 h-4">
                        {weeks.map((_, wIdx) => {
                            const label = monthLabels.find(l => l.weekIndex === wIdx);
                            return (
                                <div key={wIdx} className="w-3 shrink-0">
                                    {label && (
                                        <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                            {label.month}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Weeks Grid */}
                    <div className="flex gap-1">
                        {weeks.map((week, wIdx) => (
                            <div key={wIdx} className="grid grid-rows-7 gap-1">
                                {week.map((day, dIdx) => (
                                    <div
                                        key={dIdx}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleCellClick(e, day);
                                        }}
                                        className="w-3 h-3 rounded-sm border transition-colors cursor-pointer hover:ring-1 hover:ring-slate-400"
                                        style={getCellStyle(day)}
                                    />
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Tooltip - Absolute within container */}
            <AnimatePresence>
                {tooltip && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute z-10 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 shadow-xl pointer-events-none whitespace-nowrap"
                        style={{
                            left: tooltip.x,
                            top: tooltip.y,
                            transform: getTooltipTransform(tooltip.position)
                        }}
                    >
                        <div className="text-[10px] text-slate-400">{formatDate(tooltip.date)}</div>
                        <div className={clsx(
                            "text-xs font-semibold",
                            mode === 'expense' ? tw.expense : tw.income
                        )}>
                            ${tooltip.amount.toFixed(2)}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

function AccountManagerModal({ isOpen, onClose, accounts, onRename }) {
    if (!isOpen) return null;

    const [editing, setEditing] = useState(null);
    const [tempName, setTempName] = useState("");

    const startEdit = (acc) => {
        setEditing(acc);
        setTempName(acc);
    };

    const saveEdit = () => {
        if (tempName && tempName !== editing) {
            onRename(editing, tempName);
        }
        setEditing(null);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            >
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-white">Manage Accounts</h3>
                    <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-white" /></button>
                </div>
                <div className="p-4 max-h-[60vh] overflow-y-auto space-y-2 custom-scrollbar">
                    {accounts.map(acc => (
                        <div key={acc} className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 border border-slate-700/50">
                            {editing === acc ? (
                                <div className="flex items-center gap-2 flex-1">
                                    <input
                                        value={tempName}
                                        onChange={(e) => setTempName(e.target.value)}
                                        className="flex-1 bg-slate-900 border border-slate-600 rounded px-2 py-1 text-sm text-white focus:border-slate-500 outline-none"
                                        autoFocus
                                    />
                                    <button onClick={saveEdit} className="p-1.5 text-green-400 hover:bg-green-400/10 rounded"><Check size={16} /></button>
                                    <button onClick={() => setEditing(null)} className="p-1.5 text-slate-400 hover:bg-slate-700 rounded"><X size={16} /></button>
                                </div>
                            ) : (
                                <>
                                    <span className="text-sm text-slate-200 font-medium">{acc}</span>
                                    <button onClick={() => startEdit(acc)} className={clsx("p-1.5 text-slate-400 hover:bg-slate-700 rounded transition-colors", `hover:${tw.info}`)}>
                                        <Edit2 size={16} />
                                    </button>
                                </>
                            )}
                        </div>
                    ))}
                    {accounts.length === 0 && <div className="text-center text-slate-500 py-4">No accounts found</div>}
                </div>
                <div className="p-4 bg-slate-950/30 text-xs text-slate-500 text-center">
                    Renaming to an existing account name will merge them.
                </div>
            </motion.div>
        </div>
    )
}

function CategoryModal({ isOpen, onClose, data }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
            >
                <div className="p-4 border-b border-slate-800 flex justify-between items-center">
                    <h3 className="font-bold text-white">Expense Breakdown</h3>
                    <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-white" /></button>
                </div>
                <div className="p-0 max-h-[60vh] overflow-y-auto custom-scrollbar">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-950/50 text-slate-400 font-medium uppercase text-xs sticky top-0 backdrop-blur-md">
                            <tr>
                                <th className="px-4 py-3">Category</th>
                                <th className="px-4 py-3 text-right">Amount</th>
                                <th className="px-4 py-3 text-right">%</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                            {data.map((item, idx) => {
                                const total = data.reduce((sum, i) => sum + i.value, 0);
                                const color = COLORS[idx % COLORS.length];
                                return (
                                    <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                                        <td className="px-4 py-3 text-slate-200 flex items-center gap-2">
                                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                                            {item.name}
                                        </td>
                                        <td className="px-4 py-3 text-right font-mono text-slate-300">${item.value.toFixed(2)}</td>
                                        <td className="px-4 py-3 text-right text-slate-500">{(item.value / total * 100).toFixed(1)}%</td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </motion.div>
        </div>
    );
}

function StatCard({ label, value, icon: Icon, color, bg }) {
    return (
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-5 flex items-center gap-4">
            <div className={`p-4 rounded-xl ${bg} ${color}`}>
                <Icon size={24} />
            </div>
            <div>
                <div className="text-slate-400 text-xs uppercase tracking-wider font-semibold mb-1">{label}</div>
                <div className="text-2xl font-bold text-white">{value}</div>
            </div>
        </div>
    )
}

function CumulativeChart({ data }) {
    if (!data || data.length === 0) return <div className="h-full flex items-center justify-center text-slate-500">No data available</div>;

    return (
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
                <defs>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={theme.chart.areaGradientStart.replace('rgba', 'rgb').replace(', 0.3)', ')')} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={theme.chart.area} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={theme.chart.grid} vertical={false} />
                <XAxis
                    dataKey="date"
                    tickFormatter={(val) => {
                        const d = new Date(val);
                        return `${d.getMonth() + 1}/${d.getDate()}`
                    }}
                    stroke={theme.chart.axis}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={30}
                />
                <YAxis
                    stroke={theme.chart.axis}
                    tickFormatter={(val) => `$${val}`}
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    width={60}
                />
                <Tooltip
                    contentStyle={{ backgroundColor: theme.bg.secondary, borderColor: theme.chart.grid, borderRadius: '12px' }}
                    itemStyle={{ color: '#fff' }}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                    formatter={(val) => [`$${val.toFixed(2)}`, "Cumulative Expense"]}
                />
                <Area
                    type="monotone"
                    dataKey="cumulativeExpense"
                    stroke={theme.chart.area}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorExpense)"
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}

// Old ExpenseCalendar removed, replaced by FinancialHeatmap inside Dashboard logic
