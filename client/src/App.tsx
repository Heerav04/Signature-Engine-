import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Type, PenTool, Image as ImageIcon, Calendar, MousePointer2, Save, CircleDot, FileUp } from 'lucide-react';
import PDFViewer from './components/PDFViewer';
import './App.css';

interface FormField {
  id: string;
  type: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pageRelX: number;
  pageRelY: number;
  pageRelW: number;
  pageRelH: number;
  value?: string;
}

const toBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = error => reject(error);
  });
};

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [fields, setFields] = useState<FormField[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [isSigning, setIsSigning] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const selectedField = fields.find(f => f.id === selectedFieldId);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files[0]) {
      setFile(files[0]);
    }
  };

  const handleDragStart = (e: React.DragEvent, type: string) => {
    e.dataTransfer.setData('fieldType', type);
  };

  const handleDrop = (e: React.DragEvent, pageRect: DOMRect) => {
    const fieldType = e.dataTransfer.getData('fieldType');
    if (!fieldType) return;

    const x = e.clientX - pageRect.left;
    const y = e.clientY - pageRect.top;

    if (x < 0 || y < 0 || x > pageRect.width || y > pageRect.height) return;

    let defaultW = 150;
    let defaultH = 50;
    if (fieldType === 'signature') { defaultW = 200; defaultH = 100; }
    if (fieldType === 'image') { defaultW = 200; defaultH = 200; }
    if (fieldType === 'radio') { defaultW = 30; defaultH = 30; }
    if (fieldType === 'date') { defaultW = 120; defaultH = 40; }

    const newField: FormField = {
      id: uuidv4(),
      type: fieldType,
      label: fieldType.charAt(0).toUpperCase() + fieldType.slice(1),
      x,
      y,
      w: defaultW,
      h: defaultH,
      pageRelX: x / pageRect.width,
      pageRelY: y / pageRect.height,
      pageRelW: defaultW / pageRect.width,
      pageRelH: defaultH / pageRect.height,
    };

    setFields([...fields, newField]);
    setSelectedFieldId(newField.id);
  };

  // Click-to-add functionality
  const addField = (type: string) => {
    if (!file) {
      alert("Please upload a PDF first.");
      return;
    }

    // Default to center of first page (approx)
    // We don't know the exact PDF dimensions here easily without inspecting the viewer state, 
    // but we can assume safe relative defaults (e.g., 50% x 50%).

    let defaultW = 150;
    let defaultH = 50;
    if (type === 'signature') { defaultW = 200; defaultH = 100; }
    if (type === 'image') { defaultW = 200; defaultH = 200; }
    if (type === 'radio') { defaultW = 30; defaultH = 30; }
    if (type === 'date') { defaultW = 120; defaultH = 40; }

    // We need to know aspect ratio to set W/H correctly in relative terms if we want pixel-perfect defaults.
    // However, since we store relative W/H, we can just guess a reasonable relative size
    // say 20% width, or just rely on pixels for now and let the viewer convert?
    // The current architecture stores PIXELS in state? No, it stores BOTH pixels (x,y,w,h) AND Relative (pageRelX...).
    // Actually wait, looking at `handleDrop`, it sets `x, y` (pixels) AND `pageRelX`...
    // But `updateFieldBounds` updates both.
    // If we click add, we don't know the Page Pixel Size in App.tsx easily. 
    // We will place it at relative 0.5, 0.5 with a fixed relative size for now, 
    // and let the user resize. Or better, we define a standard "Relative Size" assumption (e.g. 0.2 width).

    const newField: FormField = {
      id: uuidv4(),
      type,
      label: type.charAt(0).toUpperCase() + type.slice(1),
      x: 0, // Pixels - placeholder, will be recalculated or used by Draggable as controlled?
      y: 0, // Pixels
      w: defaultW,
      h: defaultH,
      pageRelX: 0.4, // 40% from left
      pageRelY: 0.4, // 40% from top
      pageRelW: 0.2, // 20% width
      pageRelH: 0.05, // 5% height
      value: ''
    };

    setFields(prev => [...prev, newField]);
    setSelectedFieldId(newField.id);
  };

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedFieldId) {
        // Don't delete if editing text/input
        if (document.activeElement?.tagName === 'INPUT') return;
        setFields(prev => prev.filter(f => f.id !== selectedFieldId));
        setSelectedFieldId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFieldId]);

  const updateFieldBounds = (id: string, x: number, y: number, w: number, h: number, pageWidth: number, pageHeight: number) => {
    // Clamp to page boundaries
    const clampedX = Math.max(0, Math.min(x, pageWidth - w));
    const clampedY = Math.max(0, Math.min(y, pageHeight - h));

    setFields(prev => prev.map(f => {
      if (f.id !== id) return f;
      return {
        ...f,
        x: clampedX,
        y: clampedY,
        w,
        h,
        pageRelX: clampedX / pageWidth,
        pageRelY: clampedY / pageHeight,
        pageRelW: w / pageWidth,
        pageRelH: h / pageHeight
      };
    }));
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // ... existing ...
    if (!selectedFieldId || !e.target.files?.[0]) return;
    const base64 = await toBase64(e.target.files[0]);
    setFields(fields.map(f => f.id === selectedFieldId ? { ...f, value: base64 } : f));
  };

  // ... handleSave ...


  const handleSave = async () => {
    if (!file) return;
    setIsSigning(true);

    try {
      // Map all fields
      const backendFields = fields.map(f => {
        let val = f.value;
        // For date, default to today if empty?
        if (f.type === 'date' && !val) {
          val = new Date().toLocaleDateString();
        }
        return {
          type: f.type,
          value: val,
          x: f.pageRelX,
          y: f.pageRelY,
          w: f.pageRelW,
          h: f.pageRelH,
          pageIndex: 0 // Default to page 0 for now
        };
      });

      const payload = {
        pdfBase64: await toBase64(file),
        fields: backendFields
      };

      const response = await fetch('http://localhost:3000/sign-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Signing failed');
      }

      const data = await response.json();

      const link = document.createElement('a');
      link.href = data.signedPdfBase64;
      link.download = `signed-${file.name}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log("Audit Log:", data.audit);
      alert("Document signed successfully! Audit log in console.");

    } catch (error: any) {
      console.error(error);
      alert("Error: " + error.message);
    } finally {
      setIsSigning(false);
    }
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <h1 className="logo">Signature Engine</h1>

        <div className="upload-section">
          <label className="section-label">Upload PDF</label>
          <div className="file-input-wrapper">
            <input type="file" accept="application/pdf" onChange={handleFileChange} id="pdf-upload" hidden />
            <label htmlFor="pdf-upload" className="file-upload-btn">
              <FileUp size={16} /> Choose File
            </label>
            {file && <span className="file-name">{file.name}</span>}
          </div>
        </div>

        <div className="fields-section">
          <p className="section-label">Fields</p>
          <div className="fields-grid">
            {[
              { type: 'signature', icon: <PenTool size={18} />, label: 'Signature' },
              { type: 'text', icon: <Type size={18} />, label: 'Text' },
              { type: 'date', icon: <Calendar size={18} />, label: 'Date' },
              { type: 'image', icon: <ImageIcon size={18} />, label: 'Image' },
              { type: 'radio', icon: <CircleDot size={18} />, label: 'Radio' },
            ].map((item) => (
              <div
                key={item.type}
                draggable
                onDragStart={(e) => handleDragStart(e, item.type)}
                onClick={() => addField(item.type)}
                className="field-item"
                style={{ cursor: 'pointer' }}
              >
                <div className="field-icon">{item.icon}</div>
                <span className="field-label">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="main-content">
        <PDFViewer
          file={file}
          fields={fields}
          onFieldUpdate={updateFieldBounds}
          onFieldSelect={setSelectedFieldId}
          onDelete={(id) => {
            setFields(fields.filter(f => f.id !== id));
            if (selectedFieldId === id) setSelectedFieldId(null);
          }}
          selectedFieldId={selectedFieldId}
          onDrop={handleDrop}
        />
      </div>

      <div className="properties-panel">
        <h2 className="panel-title">Properties</h2>
        {selectedField ? (
          <div className="properties-form">
            <div className="prop-group">
              <label>ID</label>
              <div className="prop-value mono">{selectedField.id.slice(0, 8)}...</div>
            </div>

            <div className="prop-group">
              <label>Type</label>
              <div className="prop-value capitalize">{selectedField.type}</div>
            </div>

            {(selectedField.type === 'signature' || selectedField.type === 'image') && (
              <div className="signature-upload-box">
                <label>Upload Image</label>
                <input type="file" accept="image/*" onChange={handleSignatureUpload} />
                {selectedField.value && (
                  <div className="preview-img">
                    <img src={selectedField.value} alt="Preview" style={{ maxWidth: '100%' }} />
                  </div>
                )}
              </div>
            )}

            {selectedField.type === 'text' && (
              <div className="prop-group">
                <label>Text Content</label>
                <input
                  type="text"
                  value={selectedField.value || ''}
                  onChange={(e) => setFields(fields.map(f => f.id === selectedFieldId ? { ...f, value: e.target.value } : f))}
                  style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                  placeholder="Enter text..."
                />
              </div>
            )}

            {selectedField.type === 'radio' && (
              <div className="prop-group">
                <label>State</label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    checked={selectedField.value === 'checked'}
                    onChange={(e) => setFields(fields.map(f => f.id === selectedFieldId ? { ...f, value: e.target.checked ? 'checked' : '' } : f))}
                  />
                  Checked
                </label>
              </div>
            )}

            {selectedField.type === 'date' && (
              <div className="prop-group">
                <label>Date Content</label>
                <input
                  type="date"
                  value={selectedField.value || ''}
                  onChange={(e) => setFields(fields.map(f => f.id === selectedFieldId ? { ...f, value: e.target.value } : f))}
                  style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                />
              </div>
            )}

            <button className="del-btn" onClick={() => {
              setFields(fields.filter(f => f.id !== selectedFieldId));
              setSelectedFieldId(null);
            }}>
              Delete Field
            </button>
          </div>
        ) : (
          <div className="empty-state">
            <MousePointer2 size={32} />
            <p>Select a field</p>
          </div>
        )}

        <div className="action-section" style={{ display: 'flex', gap: '10px' }}>
          <button onClick={() => setIsPreviewOpen(true)} disabled={!file} className="preview-btn" style={{ flex: 1, padding: '12px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
            Preview
          </button>
          <button onClick={handleSave} disabled={!file || isSigning} className="sign-btn" style={{ flex: 1 }}>
            {isSigning ? 'Signing...' : <><Save size={18} /> Sign</>}
          </button>
        </div>
      </div>

      {isPreviewOpen && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.8)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '8px', width: '80%', height: '80%', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <h3>Document Preview</h3>
              <button onClick={() => setIsPreviewOpen(false)}>Close</button>
            </div>
            <div style={{ flex: 1, position: 'relative', width: '100%', overflow: 'hidden' }}>
              {/* PDFViewer handles its own scrolling via overflow:auto if given height:100% */}
              <PDFViewer
                file={file}
                fields={fields}
                onFieldUpdate={() => { }}
                onFieldSelect={() => { }}
                onDelete={() => { }}
                selectedFieldId={null}
                onDrop={() => { }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
