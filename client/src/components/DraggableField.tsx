import React, { useRef } from 'react';
import Draggable from 'react-draggable';
import { ResizableBox } from 'react-resizable';
import 'react-resizable/css/styles.css';
import { GripHorizontal, Type, PenTool, Calendar, Image as ImageIcon, CircleDot } from 'lucide-react';

export type FieldType = 'text' | 'signature' | 'date' | 'image' | 'radio';

interface DraggableFieldProps {
    id: string;
    type: FieldType;
    label?: string;
    x: number;
    y: number;
    w: number;
    h: number;
    onUpdate: (id: string, x: number, y: number, w: number, h: number) => void;
    onSelect: (id: string | null) => void;
    onDelete: (id: string) => void;
    isSelected: boolean;
    scale: number;
    value?: string;
}

const DraggableField: React.FC<DraggableFieldProps> = ({
    id,
    type,
    label,
    x,
    y,
    w,
    h,
    onUpdate,
    onSelect,
    onDelete,
    isSelected,
    scale,
    value,
}) => {
    const nodeRef = useRef(null);

    const getIcon = () => {
        switch (type) {
            case 'text': return <Type size={16} />;
            case 'signature': return <PenTool size={16} />;
            case 'date': return <Calendar size={16} />;
            case 'image': return <ImageIcon size={16} />;
            case 'radio': return <CircleDot size={16} />;
            default: return <Type size={16} />;
        }
    };

    const handleDrag = (_: any, data: any) => {
        onUpdate(id, data.x, data.y, w, h);
    };

    const onResize = (_: any, data: any) => {
        // data.size.width
        onUpdate(id, x, y, data.size.width, data.size.height);
    };

    return (
        <Draggable
            nodeRef={nodeRef}
            position={{ x, y }}
            onStop={handleDrag}
            onStart={() => onSelect(id)}
            bounds="parent"
            scale={scale}
        >
            <div
                ref={nodeRef}
                className="draggable-field-container"
                style={{
                    position: 'absolute',
                    zIndex: isSelected ? 100 : 20, // Higher z-index for selected
                    cursor: 'grab'
                }}
                onClick={(e) => {
                    e.stopPropagation();
                    onSelect(id);
                }}
            >
                <ResizableBox
                    width={w}
                    height={h}
                    minConstraints={[20, 20]}
                    maxConstraints={[500, 500]}
                    onResizeStop={onResize}
                    draggableOpts={{ enableUserSelectHack: false }}
                    handle={isSelected ? <span className="react-resizable-handle react-resizable-handle-se" /> : <span />}
                    className={isSelected ? 'field-selected' : 'field-normal'}
                >
                    <div className="field-content" style={{
                        width: '100%',
                        height: '100%',
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        background: isSelected ? 'rgba(59, 130, 246, 0.1)' : 'rgba(255, 255, 255, 0.5)',
                        border: isSelected ? '2px solid #3b82f6' : '1px solid #4b5563', // Solid border as per user request "small box with border"
                        boxShadow: isSelected ? '0 4px 6px rgba(0,0,0,0.1)' : '0 1px 2px rgba(0,0,0,0.05)'
                    }}>
                        <div className="field-header" style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '2px',
                            background: isSelected ? '#3b82f6' : '#e5e7eb',
                            color: isSelected ? 'white' : '#374151',
                            cursor: 'grab',
                            opacity: 1 // Always visible header
                        }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <GripHorizontal size={12} />
                                {type !== 'image' && type !== 'signature' && (
                                    <span style={{ fontSize: '10px', fontWeight: 600, textTransform: 'uppercase' }}>{label || type}</span>
                                )}
                            </div>
                            {isSelected && (
                                <div
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onDelete(id);
                                    }}
                                    style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                    title="Delete Field"
                                >
                                    <span style={{ fontSize: '14px', fontWeight: 'bold' }}>&times;</span>
                                </div>
                            )}
                        </div>

                        <div className="field-body" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2px', overflow: 'hidden' }}>
                            {(type === 'signature' || type === 'image') && value ? (
                                <img src={value} alt="Img" style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
                            ) : type === 'text' || type === 'date' ? (
                                <span style={{ fontSize: `${Math.max(10, h * 0.4)}px`, whiteSpace: 'nowrap' }}>
                                    {value || label || type}
                                </span>
                            ) : type === 'radio' ? (
                                <div style={{
                                    width: Math.min(w, h) * 0.6,
                                    height: Math.min(w, h) * 0.6,
                                    border: '2px solid black',
                                    borderRadius: '50%',
                                    background: value === 'checked' ? 'black' : 'transparent'
                                }} />
                            ) : (
                                <div style={{ color: '#9ca3af' }}>{getIcon()}</div>
                            )}
                        </div>
                    </div>
                </ResizableBox>
            </div>
        </Draggable>
    );
};

export default DraggableField;
