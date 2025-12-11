import React, { useState, useRef, useEffect } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import DraggableField from './DraggableField';

pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PDFViewerProps {
    file: File | string | null;
    fields: any[];
    onFieldUpdate: (id: string, x: number, y: number, w: number, h: number, pageW: number, pageH: number) => void;
    onFieldSelect: (id: string | null) => void;
    onDelete: (id: string) => void;
    selectedFieldId: string | null;
    onDrop: (e: React.DragEvent, pageRect: DOMRect) => void;
}

const PDFViewer: React.FC<PDFViewerProps> = ({
    file,
    fields,
    onFieldUpdate,
    onFieldSelect,
    onDelete,
    selectedFieldId,
    onDrop,
}) => {
    const pdfWrapperRef = useRef<HTMLDivElement>(null);
    const [pdfWidth, setPdfWidth] = useState<number>(0);
    const [pdfHeight, setPdfHeight] = useState<number>(0);

    useEffect(() => {
        if (!pdfWrapperRef.current) return;
        const observer = new ResizeObserver((entries) => {
            for (const entry of entries) {
                setPdfWidth(entry.contentRect.width);
            }
        });
        observer.observe(pdfWrapperRef.current);
        return () => observer.disconnect();
    }, []);

    const handlePageLoad = (pageData: any) => {
        const viewport = pageData.getViewport({ scale: pdfWidth / pageData.getViewport({ scale: 1 }).width });
        setPdfHeight(viewport.height);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (pdfWrapperRef.current) {
            const pageEl = pdfWrapperRef.current.querySelector('.react-pdf__Page');
            if (pageEl) {
                const pageRect = pageEl.getBoundingClientRect();
                onDrop(e, pageRect);
            }
        }
    };

    return (
        <div className="pdf-viewer-container" style={{ width: '100%', height: '100%', overflow: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', background: '#e5e7eb', padding: '16px' }}>
            {!file && (
                <div style={{ width: '100%', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed #9ca3af', borderRadius: '8px', background: 'white', color: '#6b7280' }}>
                    <p>No PDF selected</p>
                </div>
            )}

            {file && (
                <div
                    className="pdf-wrapper relative shadow-lg"
                    ref={pdfWrapperRef}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => onFieldSelect(null)}
                    style={{ position: 'relative', width: '100%', maxWidth: '800px', background: 'white', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                >
                    <Document
                        file={file}
                        className="flex flex-col gap-4"
                    >
                        <Page
                            pageNumber={1}
                            width={pdfWidth || undefined}
                            renderTextLayer={false}
                            renderAnnotationLayer={false}
                            onLoadSuccess={handlePageLoad}
                        />
                    </Document>

                    <div className="fields-overlay" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 50 }}>
                        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
                            {pdfWidth > 0 && pdfHeight > 0 && fields.map((field) => {
                                const pixelX = field.pageRelX * pdfWidth;
                                const pixelY = field.pageRelY * pdfHeight;
                                const pixelW = field.pageRelW * pdfWidth;
                                const pixelH = field.pageRelH * pdfHeight;

                                return (
                                    <div key={field.id} style={{ pointerEvents: 'auto', position: 'absolute', top: 0, left: 0 }}>
                                        <DraggableField
                                            {...field}
                                            x={pixelX}
                                            y={pixelY}
                                            w={pixelW}
                                            h={pixelH}
                                            onUpdate={(id, x, y, w, h) => {
                                                onFieldUpdate(id, x, y, w, h, pdfWidth, pdfHeight);
                                            }}
                                            onSelect={onFieldSelect}
                                            onDelete={onDelete}
                                            isSelected={selectedFieldId === field.id}
                                            scale={1}
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PDFViewer;
