import { useState, useRef, useEffect, useCallback } from 'react'
import { FileUpload } from './components/FileUpload'
import { Dashboard } from './components/Dashboard'
import { analyzeStatement } from './lib/gemini'
import { theme, tw } from './lib/theme'
import { Loader2, AlertCircle, Sparkles, Trash2, Plus, Download } from 'lucide-react'

// Simple ID generator
const generateId = () => Math.random().toString(36).substr(2, 9) + Date.now().toString(36);

// Helper to normalize account names (Title Case)
const normalizeAccountName = (name) => {
  if (!name || name === 'Unknown Account') return 'Unknown Account';
  return name.trim().replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
};

function App() {
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const fileInputRef = useRef(null)

  // Use ref to always have latest transactions for export
  const transactionsRef = useRef(transactions);
  useEffect(() => {
    transactionsRef.current = transactions;
  }, [transactions]);

  const handleExport = useCallback(() => {
    const dataStr = JSON.stringify(transactionsRef.current, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ai-accountant-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [])

  const handleTransactionUpdate = (id, field, value) => {
    setTransactions(prev => prev.map(t =>
      t.id === id ? { ...t, [field]: value } : t
    ));
  }

  const handleAccountRename = (oldName, newName) => {
    const normalizedNew = normalizeAccountName(newName);
    setTransactions(prev => prev.map(t =>
      t.accountName === oldName ? { ...t, accountName: normalizedNew } : t
    ));
  }

  const processFiles = async (files) => {
    if (!files || files.length === 0) return;

    setLoading(true)
    setError(null)

    let newTransactions = [];
    let errorMsg = null;

    try {
      // Process files sequentially to avoid overwhelming the client/API
      const validTypes = ['application/pdf', 'text/csv', 'image/png', 'image/jpeg', 'image/jpg', 'application/vnd.ms-excel', 'application/json'];

      let validFiles = Array.from(files).filter(f => {
        // Check mime type or extension
        const isTypeValid = validTypes.some(t => (f.type && t.includes(t)) || (f.type && f.type.startsWith('image/')));
        const isExtValid = /\.(pdf|csv|png|jpg|jpeg|json)$/i.test(f.name);
        return (isTypeValid || isExtValid) && !f.name.startsWith('.');
      });

      if (validFiles.length === 0 && files.length > 0) {
        setError("No supported files found (PDF, CSV, Images, JSON).");
        setLoading(false);
        return;
      }

      setProgress({ current: 0, total: validFiles.length });

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];

        // Handle JSON Import (Cache Restoration)
        if (file.type === 'application/json' || file.name.endsWith('.json')) {
          try {
            const text = await new Promise((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = e => resolve(e.target.result);
              reader.onerror = reject;
              reader.readAsText(file);
            });
            const data = JSON.parse(text);
            let loaded = [];
            if (Array.isArray(data)) {
              loaded = data;
            } else if (data.transactions && Array.isArray(data.transactions)) {
              loaded = data.transactions;
            }

            // Enhance loaded data with IDs if missing and normalize accounts
            loaded = loaded.map(t => ({
              ...t,
              id: t.id || generateId(),
              accountName: normalizeAccountName(t.accountName)
            }));

            newTransactions = [...newTransactions, ...loaded];

          } catch (err) {
            console.error("Failed to parse JSON file", err);
            errorMsg = `Failed to parse JSON: ${file.name}`;
          }
          setProgress(prev => ({ ...prev, current: i + 1 }));
          continue; // Skip Gemini analysis for JSON
        }

        try {
          const result = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = async () => {
              try {
                const base64Data = reader.result.split(',')[1];
                const mimeType = file.type;
                const text = await analyzeStatement(base64Data, mimeType);
                resolve(text);
              } catch (e) { reject(e); }
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });

          if (result.transactions) {
            // Add IDs and Normalize
            const processed = result.transactions.map(t => ({
              ...t,
              id: generateId(),
              accountName: normalizeAccountName(t.accountName)
            }));
            newTransactions = [...newTransactions, ...processed];
          }
        } catch (err) {
          console.error(`Error processing file ${file.name}:`, err);
          errorMsg = `Failed to process ${file.name}: ${err.message}`;
        }

        // Update progress
        setProgress(prev => ({ ...prev, current: i + 1 }));
      }

      if (newTransactions.length > 0) {
        setTransactions(prev => {
          // Merge and sort by date descending
          const combined = [...prev, ...newTransactions];
          return combined.sort((a, b) => new Date(b.date) - new Date(a.date));
        });
      } else if (errorMsg) {
        setError(errorMsg);
      }

    } catch (e) {
      setError("An unexpected error occurred processing files.");
    } finally {
      setLoading(false);
      setProgress({ current: 0, total: 0 }); // Reset progress
    }
  }

  const handleClear = () => {
    if (confirm("Are you sure you want to clear all data?")) {
      setTransactions([]);
      setError(null);
    }
  }

  // Handle hidden input change for the "Add More" button
  const handleAddMoreChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(Array.from(e.target.files));
    }
    // Reset input value so same file can be selected again if needed
    e.target.value = '';
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans selection:bg-blue-500/30 overflow-x-hidden">
      {/* Hidden Input for Add More */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleAddMoreChange}
        className="hidden"
        multiple
        accept=".pdf,.csv,.png,.jpg,.jpeg,image/*"
      />

      {/* Header */}
      <header className="border-b border-white/5 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: theme.primary }}>
              <Sparkles size={16} className="text-white" />
            </div>
            <h1 className="font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              Accountant.AI
            </h1>
          </div>

          {transactions.length > 0 && (
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={handleClear}
                className={`flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium ${tw.btnAccentOutline} p-2 sm:px-3 sm:py-2 rounded-lg transition-colors`}
                disabled={loading}
                title="Clear Data"
              >
                <Trash2 size={16} />
                <span className="hidden sm:inline">Clear</span>
              </button>
              <button
                onClick={handleExport}
                className={`flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium ${tw.btnSecondaryOutline} p-2 sm:px-3 sm:py-2 rounded-lg transition-colors`}
                disabled={loading}
                title="Export JSON"
              >
                <Download size={16} />
                <span className="hidden sm:inline">Export</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className={`flex items-center justify-center gap-1.5 text-xs sm:text-sm font-medium ${tw.btnPrimary} p-2 sm:px-3 sm:py-2 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed`}
                title="Add Files"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                <span className="hidden sm:inline">Add</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="p-3 sm:p-6 md:p-12">
        {transactions.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-6 sm:space-y-10 animate-in fade-in zoom-in duration-500 px-1">
            <div className="text-center space-y-4 sm:space-y-6">
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full ${tw.incomeBg} border border-[${theme.primary}]/20 ${tw.income} text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-2 sm:mb-4`}>
                <Sparkles size={12} />
                Powered by Gemini 2.5 Flash
              </div>
              <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white">
                Your Finances,<br />
                <span className={tw.info}>
                  Simplified.
                </span>
              </h2>
              <p className="text-slate-400 max-w-lg mx-auto text-sm sm:text-lg leading-relaxed px-2">
                Upload your bank statement PDFs or images to instantly extract transactions and visualize your spending habits.
              </p>
            </div>

            <div className="w-full flex justify-center px-2">
              <FileUpload onFileSelect={processFiles} />
            </div>

            {error && (
              <div className="flex items-center gap-3 text-rose-300 bg-rose-950/30 px-5 py-3 rounded-xl border border-rose-500/20 animate-in slide-in-from-bottom-2">
                <AlertCircle size={20} className="shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}
          </div>
        )}

        {loading && transactions.length === 0 && (
          <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-8 animate-in fade-in duration-500">
            <div className="relative">
              <div className="w-20 h-20 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles size={24} className="text-blue-500/50 animate-pulse" />
              </div>
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-2xl font-semibold text-white">Analyzing Statements...</h3>
              <p className="text-slate-400">Processing file {progress.current} of {progress.total}</p>
              {/* Progress Bar */}
              <div className="w-64 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-blue-500 transition-all duration-300 ease-out"
                  style={{ width: `${(progress.current / progress.total) * 100}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {transactions.length > 0 && (
          <div className="space-y-6">
            {loading && progress.total > 0 && (
              <div className="flex flex-col items-center justify-center p-8 bg-slate-800/50 rounded-2xl border border-slate-700/50 animate-in fade-in">
                <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
                <div className="text-slate-300 font-medium mb-2">Analyzing Statements...</div>
                <div className="w-64 h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 transition-all duration-300 ease-out"
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  />
                </div>
                <div className="text-xs text-slate-500 mt-2">Processing file {progress.current} of {progress.total}</div>
              </div>
            )}

            {!loading && <Dashboard
              transactions={transactions}
              onUpdateTransaction={handleTransactionUpdate}
              onRenameAccount={handleAccountRename}
            />}
          </div>
        )}
      </main>
    </div>
  )
}

export default App
