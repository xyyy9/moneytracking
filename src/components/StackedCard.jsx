import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { theme } from '../lib/theme';

// Spring physics for smooth animations
const springConfig = {
    type: "spring",
    stiffness: 500,
    damping: 35,
    mass: 0.8,
};

export function StackedCard({
    id,
    title,
    icon: Icon,
    isExpanded,
    onToggle,
    miniPreview,
    children,
}) {
    const handleToggle = () => {
        onToggle(id);
    };

    return (
        <motion.div
            layout
            className="bg-slate-800/80 backdrop-blur-xl border border-slate-700/50 rounded-2xl overflow-hidden shadow-lg"
            transition={springConfig}
        >
            {/* Card Header - Always visible */}
            <motion.div
                className="flex items-center justify-between p-3 cursor-pointer select-none active:bg-slate-700/30 transition-colors"
                onClick={handleToggle}
                whileTap={{ scale: 0.99 }}
            >
                <div className="flex items-center gap-2.5">
                    <div
                        className="p-1.5 rounded-lg"
                        style={{ backgroundColor: `${theme.primary}20` }}
                    >
                        <Icon size={16} style={{ color: theme.primary }} />
                    </div>
                    <h3 className="font-semibold text-white text-sm">{title}</h3>
                </div>

                <div className="flex items-center gap-2">
                    {/* Mini Preview (when collapsed) */}
                    <AnimatePresence mode="wait">
                        {!isExpanded && miniPreview && (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.15 }}
                            >
                                {miniPreview}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Chevron indicator */}
                    <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                        className="text-slate-500"
                    >
                        <ChevronDown size={18} />
                    </motion.div>
                </div>
            </motion.div>

            {/* Expanded Content */}
            <AnimatePresence initial={false}>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                            height: { ...springConfig, stiffness: 400 },
                            opacity: { duration: 0.2 }
                        }}
                        className="overflow-hidden"
                    >
                        <div className="px-3 pb-3 pt-1 border-t border-slate-700/30">
                            {children}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

export default StackedCard;
