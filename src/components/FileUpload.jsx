import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload } from 'lucide-react';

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
        <div className="w-full">
            <div
                {...getRootProps()}
                className={`
                    flex flex-col items-center justify-center p-8 sm:p-12
                    border-2 border-dashed rounded-2xl cursor-pointer
                    transition-all duration-200
                    ${isDragActive
                        ? 'border-slate-500 bg-slate-800/50'
                        : 'border-slate-700 hover:border-slate-600 hover:bg-slate-800/30'}
                `}
            >
                <input {...getInputProps()} />

                <Upload
                    className={`w-8 h-8 mb-4 transition-colors ${isDragActive ? 'text-slate-300' : 'text-slate-500'}`}
                />

                <p className="text-slate-300 text-sm sm:text-base mb-1">
                    {isDragActive ? 'Drop to upload' : 'Upload statements'}
                </p>
                <p className="text-slate-500 text-xs">
                    PDF, CSV, Images, or JSON
                </p>
            </div>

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
                className="w-full mt-3 text-xs text-slate-500 hover:text-slate-400 transition-colors"
            >
                or select entire folder
            </button>
        </div>
    );
}
