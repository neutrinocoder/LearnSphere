
import React, { useState } from 'react';
import { AppMode, Source } from './types';
import StudySection from './components/StudySection';
import GameSection from './components/GameSection';
import ChemistryHub from './components/ChemistryHub';
import { BookOpenIcon, Gamepad2Icon, FlaskConicalIcon, AtomIcon } from './components/IconComponents';
import { biologyContent, chemistryContent, physicsContent } from './content/studyContent';

const App: React.FC = () => {
  const [appMode, setAppMode] = useState<AppMode>(AppMode.Hub);
  const [coins, setCoins] = useState<number>(0);

  const [sources, setSources] = useState<Record<string, Source[]>>({
    biology: [{
        id: 'default-bio',
        title: 'Biology Handbook',
        content: biologyContent,
        enabled: true,
        type: 'preset'
    }],
    chemistry: [{
        id: 'default-chem',
        title: 'Chemistry Handbook',
        content: chemistryContent,
        enabled: true,
        type: 'preset'
    }],
    physics: [{
        id: 'default-phys',
        title: 'Physics Handbook',
        content: physicsContent,
        enabled: true,
        type: 'preset'
    }]
  });

  const handleUpdateSources = (subject: string, newSources: Source[]) => {
    setSources(prev => ({
        ...prev,
        [subject]: newSources
    }));
  };

  const renderContent = () => {
    switch (appMode) {
      case AppMode.Study:
        return (
            <StudySection 
                subject="biology" 
                onBackToHub={() => setAppMode(AppMode.Hub)} 
                sources={sources.biology}
                onUpdateSources={(newSources) => handleUpdateSources('biology', newSources)}
            />
        );
      case AppMode.Chemistry:
        return (
            <ChemistryHub 
                onBackToHub={() => setAppMode(AppMode.Hub)} 
                sources={sources.chemistry}
                onUpdateSources={(newSources) => handleUpdateSources('chemistry', newSources)}
            />
        );
      case AppMode.Physics:
        return (
            <StudySection 
                subject="physics" 
                onBackToHub={() => setAppMode(AppMode.Hub)} 
                sources={sources.physics}
                onUpdateSources={(newSources) => handleUpdateSources('physics', newSources)}
            />
        );
      case AppMode.Game:
        return (
            <GameSection 
                onBackToHub={() => setAppMode(AppMode.Hub)}
                coins={coins}
                setCoins={setCoins}
            />
        );
      case AppMode.Hub:
      default:
        return (
          <div className="flex flex-col items-center justify-center animate-fade-in space-y-8">
            <h2 className="text-3xl font-bold text-center">Choose Your Experience</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 w-full max-w-6xl px-4">
              <button
                onClick={() => setAppMode(AppMode.Study)}
                className="flex flex-col items-center justify-center p-6 bg-slate-700 hover:bg-sky-600 rounded-lg transition-all duration-200 transform hover:scale-105 space-y-4"
                aria-label="Enter Biology Study Mode"
              >
                <BookOpenIcon />
                <span className="text-xl font-semibold">Biology</span>
                <p className="text-slate-300 text-center text-sm">Learn with AI-generated quizzes, flashcards, and tests.</p>
              </button>
               <button
                onClick={() => setAppMode(AppMode.Chemistry)}
                className="flex flex-col items-center justify-center p-6 bg-slate-700 hover:bg-green-600 rounded-lg transition-all duration-200 transform hover:scale-105 space-y-4"
                aria-label="Enter Chemistry Mode"
              >
                <FlaskConicalIcon />
                <span className="text-xl font-semibold">Chemistry</span>
                <p className="text-slate-300 text-center text-sm">Explore the periodic table, valencies, and chemical bonds.</p>
              </button>
              <button
                onClick={() => setAppMode(AppMode.Physics)}
                className="flex flex-col items-center justify-center p-6 bg-slate-700 hover:bg-orange-600 rounded-lg transition-all duration-200 transform hover:scale-105 space-y-4"
                aria-label="Enter Physics Mode"
              >
                <AtomIcon />
                <span className="text-xl font-semibold">Physics</span>
                <p className="text-slate-300 text-center text-sm">Master forces, mass, density, and physical laws.</p>
              </button>
              <button
                onClick={() => setAppMode(AppMode.Game)}
                className="flex flex-col items-center justify-center p-6 bg-slate-700 hover:bg-indigo-600 rounded-lg transition-all duration-200 transform hover:scale-105 space-y-4"
                aria-label="Enter Game Mode"
              >
                <Gamepad2Icon />
                <span className="text-xl font-semibold">Game</span>
                <p className="text-slate-300 text-center text-sm">Play a shooter, take 'jobs' to earn coins, and upgrade your gear.</p>
              </button>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center p-4 font-sans">
       <div className="w-full max-w-6xl mx-auto flex flex-col flex-grow">
        <header className="text-center mb-8 pt-4">
            <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-500">
              LearnSphere
            </h1>
            <p className="text-slate-400 mt-2 text-lg">AI-Powered Learning & Gaming</p>
        </header>
        <main className="bg-slate-800 rounded-2xl shadow-2xl p-2 sm:p-4 md:p-8 flex flex-col justify-center flex-grow">
            {renderContent()}
        </main>
        <footer className="text-center mt-8 text-slate-500 text-sm pb-4">
            <p>Powered by Google Gemini. Transform any topic into an interactive experience.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;