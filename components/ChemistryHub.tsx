
import React, { useState } from 'react';
import StudySection from './StudySection';
import PeriodicTable from './PeriodicTable';
import { BookOpenIcon, TableIcon } from './IconComponents';
import { Source } from '../types';

interface ChemistryHubProps {
    onBackToHub: () => void;
    sources: Source[];
    onUpdateSources: (newSources: Source[]) => void;
}

const ChemistryHub: React.FC<ChemistryHubProps> = ({ onBackToHub, sources, onUpdateSources }) => {
    const [mode, setMode] = useState<'hub' | 'study' | 'table'>('hub');

    if (mode === 'study') {
        // We pass a function to onBackToHub that sets the internal mode back to 'hub'
        return (
            <StudySection 
                subject="chemistry" 
                onBackToHub={() => setMode('hub')} 
                sources={sources}
                onUpdateSources={onUpdateSources}
            />
        );
    }

    if (mode === 'table') {
        return <PeriodicTable onBack={() => setMode('hub')} />;
    }

    // Default 'hub' view
    return (
        <div className="flex flex-col h-full">
            <div className="flex-shrink-0 mb-4">
                <button onClick={onBackToHub} className="text-sky-400 hover:text-sky-300 transition-colors text-sm underline">
                    &larr; Back to Main Hub
                </button>
            </div>
            <div className="flex-grow flex flex-col items-center justify-center animate-fade-in space-y-8">
                <h2 className="text-3xl font-bold text-center">Chemistry Zone</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-2xl">
                    <button
                        onClick={() => setMode('study')}
                        className="flex flex-col items-center justify-center p-8 bg-slate-700 hover:bg-green-600 rounded-lg transition-all duration-200 transform hover:scale-105 space-y-4"
                        aria-label="Enter Chemistry Study Games"
                    >
                        <BookOpenIcon />
                        <span className="text-2xl font-semibold">Study Games</span>
                        <p className="text-slate-300 text-center">Quizzes, flashcards, and valency tables.</p>
                    </button>
                    <button
                        onClick={() => setMode('table')}
                        className="flex flex-col items-center justify-center p-8 bg-slate-700 hover:bg-teal-600 rounded-lg transition-all duration-200 transform hover:scale-105 space-y-4"
                        aria-label="View Periodic Table"
                    >
                        <TableIcon />
                        <span className="text-2xl font-semibold">Periodic Table</span>
                        <p className="text-slate-300 text-center">Interactive table with valencies and atomic data.</p>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ChemistryHub;
