import React, { useState } from 'react';
import { periodicTableData, ElementData } from '../data/periodicTableData';

// Color definitions with hex codes for inline styling
const valencyColorStyles: { [key: string]: { bg: string; border: string } } = {
    '+1': { bg: '#b91c1c', border: '#ef4444' }, // red-700, red-500
    '+2': { bg: '#c2410c', border: '#f97316' }, // orange-700, orange-500
    '+3': { bg: '#a16207', border: '#eab308' }, // amber-700, amber-500
    '+4': { bg: '#4d7c0f', border: '#84cc16' }, // lime-700, lime-500
    '-1': { bg: '#0369a1', border: '#38bdf8' }, // sky-700, sky-500
    '-2': { bg: '#4338ca', border: '#6366f1' }, // indigo-700, indigo-500
    '-3': { bg: '#6d28d9', border: '#8b5cf6' }, // violet-700, violet-500
    '0': { bg: '#64748b', border: '#94a3b8' },  // noble gas / slate-500, slate-400
    'lanthanide': { bg: '#134e4a', border: '#14b8a6' }, // teal-800, teal-500
    'actinide': { bg: '#86198f', border: '#c026d3' },  // fuchsia-800, fuchsia-500
    'unknown': { bg: '#475569', border: '#94a3b8' },  // slate-600, slate-400
    'default': { bg: '#334155', border: '#64748b' }, // slate-700, slate-500
};

// Helper to get style for a single valency number
const getValencyStyle = (v: number): { bg: string; border: string } => {
    if (v === 0) return valencyColorStyles['0'];
    const key = `${v > 0 ? '+' : ''}${v}`;
    return valencyColorStyles[key] || valencyColorStyles.default;
};


// Main function to generate inline styles for an element
const generateElementStyle = (element: ElementData): React.CSSProperties => {
    // Lanthanides & Actinides have special solid colors
    if (element.atomicNumber >= 57 && element.atomicNumber <= 71) {
        const s = valencyColorStyles.lanthanide;
        return { backgroundColor: s.bg, borderColor: s.border };
    }
    if (element.atomicNumber >= 89 && element.atomicNumber <= 103) {
        const s = valencyColorStyles.actinide;
        return { backgroundColor: s.bg, borderColor: s.border };
    }

    const { valencies } = element;

    if (valencies.length === 0) {
        const s = valencyColorStyles.unknown;
        return { backgroundColor: s.bg, borderColor: s.border };
    }

    if (valencies.length === 1) {
        const style = getValencyStyle(valencies[0]);
        return { backgroundColor: style.bg, borderColor: style.border };
    }

    // Handle multiple valencies with a linear gradient
    const colors = valencies.map(v => getValencyStyle(v).bg);
    const numColors = colors.length;
    const step = 100 / numColors;
    
    const colorStops = colors.map((color, i) => 
        `${color} ${i * step}%, ${color} ${(i + 1) * step}%`
    ).join(', ');

    const gradient = `linear-gradient(to right, ${colorStops})`;
    
    // Use a default border for gradient elements to maintain consistency
    return { background: gradient, borderColor: valencyColorStyles.default.border };
};

const ElementDetailModal: React.FC<{ element: ElementData; onClose: () => void }> = ({ element, onClose }) => {
    const mainStyle = generateElementStyle(element);

    return (
        <div 
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 animate-fade-in p-4"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div 
                className="bg-slate-800 rounded-lg shadow-2xl p-6 w-full max-w-md flex gap-6 relative"
                onClick={(e) => e.stopPropagation()}
            >
                <button onClick={onClose} className="absolute top-2 right-4 text-3xl text-slate-400 hover:text-white" aria-label="Close element details">&times;</button>
                
                {/* Element Tile Preview */}
                <div 
                    className="w-32 h-32 p-2 rounded border-2 text-white flex flex-col justify-around flex-shrink-0"
                    style={mainStyle}
                >
                    <div className="flex justify-start text-sm">
                        <span>{element.atomicNumber}</span>
                    </div>
                    <div className="text-center">
                        <h3 className="text-4xl font-bold">{element.symbol}</h3>
                        <p className="text-xs truncate">{element.name}</p>
                    </div>
                    <div className="h-2"></div>
                </div>

                {/* Valencies List */}
                <div className="flex flex-col">
                    <h3 className="text-2xl font-bold text-sky-400">{element.name}</h3>
                    <p className="text-slate-400 mb-4">Common Valencies</p>
                    {element.valencies.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                            {element.valencies.map((v) => {
                                const valencyStyle = getValencyStyle(v);
                                return (
                                    <span 
                                        key={v}
                                        className="px-3 py-1 rounded-full text-sm font-bold border-2"
                                        style={{ backgroundColor: valencyStyle.bg, borderColor: valencyStyle.border }}
                                    >
                                        {v > 0 ? `+${v}` : v}
                                    </span>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="text-slate-500 italic">Valencies are not well-established for this element.</p>
                    )}
                </div>
            </div>
        </div>
    );
};


const ElementTile: React.FC<{ element: ElementData; onClick: () => void; }> = ({ element, onClick }) => {
    const dynamicStyle = generateElementStyle(element);
    return (
        <button
            onClick={onClick}
            className="p-1 rounded border-2 text-white transition-all duration-200 cursor-pointer flex flex-col justify-around h-full w-full hover:brightness-125 focus:outline-none focus:ring-2 focus:ring-sky-400"
            style={dynamicStyle}
            aria-label={`View details for ${element.name}`}
        >
            <div className="flex justify-start text-[10px] sm:text-xs">
                <span>{element.atomicNumber}</span>
            </div>
            <div className="text-center">
                <h3 className="text-base sm:text-2xl font-bold">{element.symbol}</h3>
                <p className="text-[9px] sm:text-[10px] truncate leading-tight">{element.name}</p>
            </div>
            <div className="text-center text-[8px] sm:text-[9px] h-3 overflow-hidden leading-tight font-mono">
                {element.valencies.join(', ')}
            </div>
        </button>
    );
};

const Legend: React.FC = () => (
    <div className="flex flex-wrap justify-center gap-x-3 sm:gap-x-4 gap-y-1 sm:gap-y-2 p-2 text-xs bg-slate-900/50 rounded-lg">
        {[
            { label: '+1', style: { backgroundColor: valencyColorStyles['+1'].bg } },
            { label: '+2', style: { backgroundColor: valencyColorStyles['+2'].bg } },
            { label: '+3', style: { backgroundColor: valencyColorStyles['+3'].bg } },
            { label: '+4', style: { backgroundColor: valencyColorStyles['+4'].bg } },
            { label: '-1', style: { backgroundColor: valencyColorStyles['-1'].bg } },
            { label: '-2', style: { backgroundColor: valencyColorStyles['-2'].bg } },
            { label: '-3', style: { backgroundColor: valencyColorStyles['-3'].bg } },
            { label: 'Variable', style: { background: `linear-gradient(to right, ${valencyColorStyles['+2'].bg} 50%, ${valencyColorStyles['-2'].bg} 50%)` } },
            { label: 'Noble Gas', style: { backgroundColor: valencyColorStyles['0'].bg } },
            { label: 'Unknown', style: { backgroundColor: valencyColorStyles.unknown.bg } },
            { label: 'Lanthanide', style: { backgroundColor: valencyColorStyles.lanthanide.bg } },
            { label: 'Actinide', style: { backgroundColor: valencyColorStyles.actinide.bg } },
        ].map(({ label, style }) => (
            <div key={label} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-sm" style={style}></div>
                <span>{label}</span>
            </div>
        ))}
    </div>
);


const PeriodicTable: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [selectedElement, setSelectedElement] = useState<ElementData | null>(null);

    const mainElements = periodicTableData.filter(el => el.group !== -1);
    const lanthanides = periodicTableData.filter(el => el.atomicNumber >= 57 && el.atomicNumber <= 71);
    const actinides = periodicTableData.filter(el => el.atomicNumber >= 89 && el.atomicNumber <= 103);
    
    const lanthanideStyle = { backgroundColor: valencyColorStyles.lanthanide.bg, borderColor: valencyColorStyles.lanthanide.border };
    const actinideStyle = { backgroundColor: valencyColorStyles.actinide.bg, borderColor: valencyColorStyles.actinide.border };

    return (
        <div className="flex flex-col h-full w-full p-1 sm:p-2 animate-fade-in">
             <div className="flex-shrink-0 mb-2 flex justify-between items-center">
                <button onClick={onBack} className="text-sky-400 hover:text-sky-300 transition-colors text-sm underline">
                    &larr; Back to Chemistry Zone
                </button>
                <h2 className="text-lg sm:text-2xl font-bold text-green-400 text-center">Periodic Table of Elements</h2>
                 <div className="w-24 sm:w-36"></div> {/* Spacer */}
            </div>

            <div className="flex-grow grid grid-cols-[repeat(18,_minmax(0,_1fr))] gap-1 auto-rows-[minmax(0,_1fr)]">
                {mainElements.map(el => (
                    <div key={el.atomicNumber} style={{ gridColumn: el.group, gridRow: el.period }}>
                        <ElementTile element={el} onClick={() => setSelectedElement(el)} />
                    </div>
                ))}
                 <div style={{ gridColumn: 3, gridRow: 6, ...lanthanideStyle }} className="text-center text-xs p-1 rounded border-2 flex items-center justify-center">57-71</div>
                <div style={{ gridColumn: 3, gridRow: 7, ...actinideStyle }} className="text-center text-xs p-1 rounded border-2 flex items-center justify-center">89-103</div>
            </div>

            <div className="mt-4 grid grid-cols-[repeat(16,_minmax(0,_1fr))] gap-1 auto-rows-[minmax(0,_1fr)]">
                {/* Labels for Lanthanide/Actinide rows */}
                <div style={{ gridColumn: 1, gridRow: 1 }} className="flex items-center justify-center text-xs text-slate-400 font-bold">La</div>
                <div style={{ gridColumn: 1, gridRow: 2 }} className="flex items-center justify-center text-xs text-slate-400 font-bold">Ac</div>

                {lanthanides.map((el, index) => (
                    <div key={el.atomicNumber} style={{ gridColumn: index + 2, gridRow: 1 }}>
                        <ElementTile element={el} onClick={() => setSelectedElement(el)} />
                    </div>
                ))}
                {actinides.map((el, index) => (
                    <div key={el.atomicNumber} style={{ gridColumn: index + 2, gridRow: 2 }}>
                        <ElementTile element={el} onClick={() => setSelectedElement(el)} />
                    </div>
                ))}
            </div>

            <div className="mt-4 flex-shrink-0">
                <Legend />
            </div>

            {selectedElement && <ElementDetailModal element={selectedElement} onClose={() => setSelectedElement(null)} />}
        </div>
    );
};

export default PeriodicTable;
