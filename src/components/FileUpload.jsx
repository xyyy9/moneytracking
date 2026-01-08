import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileText, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { theme, tw } from '../lib/theme';

export function FileUpload({ onFileSelect }) {
    const onDrop = useCallback(acceptedFiles => {
        if (acceptedFiles?.length > 0) {
            onFileSelect(acceptedFiles);
        }
    }, [onFileSelect]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'application/pdf': ['.pdf'],
            'image/*': ['.png', '.jpg', '.jpeg'],
            'text/csv': ['.csv'],
            'application/json': ['.json']
        },
        multiple: true
    });

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-xl mx-auto"
        >
            <div
                {...getRootProps()}
                className={`
          relative overflow-hidden group
          flex flex-col items-center justify-center p-6 sm:p-12
          border-2 border-dashed rounded-2xl sm:rounded-3xl cursor-pointer
          transition-all duration-300
          ${isDragActive
                        ? `border-[${theme.primary}] bg-[${theme.primary}]/10 scale-[1.02]`
                        : 'border-slate-700 bg-slate-800/30 hover:border-slate-500/50 hover:bg-slate-800/50'}
        `}
            >
                <input {...getInputProps()} />

                <div className="absolute inset-0 bg-slate-700/10 opacity-0 group-hover:opacity-100 transition-opacity" />

                <div className={`
          p-3 sm:p-5 rounded-xl sm:rounded-2xl mb-4 sm:mb-6 shadow-xl transition-transform duration-300 group-hover:scale-110
          ${isDragActive ? `bg-[${theme.primary}] text-white` : `bg-slate-800 ${tw.info} ring-1 ring-white/10`}
        `}>
                    <UploadCloud className="w-8 h-8 sm:w-10 sm:h-10" />
                </div>

                <h3 className="text-lg sm:text-2xl font-bold mb-2 sm:mb-3 text-white">Upload Statements</h3>
                <p className="text-slate-400 text-center mb-4 sm:mb-8 max-w-xs leading-relaxed text-xs sm:text-base">
                    Drag & drop your bank statement (PDF, CSV, Images) or <b>JSON</b> cache.
                </p>

                <div className="flex items-center gap-3 sm:gap-4 text-[10px] sm:text-xs font-semibold text-slate-500 bg-slate-900/50 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full border border-slate-700/50">
                    <span className="flex items-center gap-1"><FileText className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> PDF / CSV</span>
                    <span className="w-px h-3 bg-slate-700" />
                    <span className="flex items-center gap-1"><ImageIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> JPEG / PNG</span>
                </div>
            </div>

            <div className="mt-3 sm:mt-4 text-center">
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.webkitdirectory = true;
                        input.directory = true;
                        input.multiple = true;
                        input.onchange = (e) => {
                            if (e.target.files && e.target.files.length > 0) {
                                onFileSelect(e.target.files);
                            }
                        };
                        input.click();
                    }}
                    className={`text-[10px] sm:text-xs font-medium text-slate-500 hover:${tw.info} transition-colors flex items-center justify-center gap-1`}
                >
                    or select an entire folder
                </button>
            </div>
        </motion.div>
    );
}
