import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import { useDocuments } from '../hooks/useDocuments';

export function DocumentUpload() {
  const { documents, uploadDocument } = useDocuments();

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      acceptedFiles.forEach(file => uploadDocument(file));
    },
    [uploadDocument]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxSize: 10 * 1024 * 1024, // 10 MB
    multiple: true,
  });

  const statusIcon = (status: string) => {
    if (status === 'ready') return <CheckCircle size={14} className="text-green-400" />;
    if (status === 'error') return <AlertCircle size={14} className="text-red-400" />;
    return <Loader size={14} className="text-yellow-400 animate-spin" />;
  };

  return (
    <div className="p-3 border-b border-gray-700">
      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-indigo-400 bg-indigo-900/20'
            : 'border-gray-600 hover:border-gray-400'
        }`}
      >
        <input {...getInputProps()} />
        <Upload size={20} className="mx-auto mb-2 text-gray-400" />
        <p className="text-xs text-gray-400">
          {isDragActive ? 'Drop PDF here' : 'Drop PDF or click to upload'}
        </p>
        <p className="text-xs text-gray-600 mt-1">Max 10 MB per file</p>
      </div>

      {/* Uploaded document list */}
      {documents.length > 0 && (
        <ul className="mt-3 space-y-1">
          {documents.map(doc => (
            <li key={doc.id} className="flex items-center gap-2 text-xs text-gray-300">
              <FileText size={12} className="shrink-0 text-gray-500" />
              <span className="truncate flex-1">{doc.fileName}</span>
              {statusIcon(doc.status)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
