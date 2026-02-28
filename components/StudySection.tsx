
import React, { useState, useCallback, useMemo } from 'react';
import { GameType, QuizQuestion, Flashcard, FillInTheBlank, WrittenTestQuestion, ValencyItem, Source } from '../types';
import { generateGameData } from '../services/geminiService';
import GameSelection from './GameSelection';
import QuizGame from './QuizGame';
import FlashcardGame from './FlashcardGame';
import FillInTheBlanksGame from './FillInTheBlanksGame';
import WrittenTestGame from './WrittenTestGame';
import ValencyTableGame from './ValencyTableGame';
import LoadingSpinner from './LoadingSpinner';

interface StudySectionProps {
    onBackToHub: () => void;
    subject: 'biology' | 'chemistry' | 'physics';
    sources: Source[];
    onUpdateSources: (newSources: Source[]) => void;
}

const StudySection: React.FC<StudySectionProps> = ({ onBackToHub, subject, sources, onUpdateSources }) => {
  // Combined content for game generation
  const combinedContent = useMemo(() => {
    return sources
      .filter(s => s.enabled)
      .map(s => s.content)
      .join('\n\n--- NEXT SOURCE ---\n\n');
  }, [sources]);

  const [gameType, setGameType] = useState<GameType | null>(null);
  const [gameData, setGameData] = useState<Array<QuizQuestion | Flashcard | FillInTheBlank | WrittenTestQuestion | ValencyItem>>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // New state for game customization
  const [itemCount, setItemCount] = useState<number>(5);
  const [strictness, setStrictness] = useState<'Strict' | 'Medium' | 'Lenient'>('Medium');
  const [duration, setDuration] = useState<number>(5); // in minutes

  const handleAddSource = (newSource: Source) => {
    onUpdateSources([...sources, newSource]);
  };

  const handleToggleSource = (id: string) => {
    onUpdateSources(sources.map(s => s.id === id ? { ...s, enabled: !s.enabled } : s));
  };

  const handleRemoveSource = (id: string) => {
    onUpdateSources(sources.filter(s => s.id !== id));
  };
  
  const handleUpdateSource = (id: string, newContent: string) => {
      onUpdateSources(sources.map(s => s.id === id ? { ...s, content: newContent } : s));
  };

  const handleGameStart = useCallback(async (selectedGameType: GameType) => {
    if (!combinedContent.trim()) {
      setError('Please enable at least one source or add content.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGameType(selectedGameType);
    setGameData([]);

    try {
      const data = await generateGameData(combinedContent, selectedGameType, itemCount);
      if (data && data.length > 0) {
        setGameData(data);
      } else {
        setError('Could not generate a game from the provided content. Please try a different topic or be more specific.');
        setGameType(null);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred while generating the game. Please check your API key and try again.');
      setGameType(null);
    } finally {
      setIsLoading(false);
    }
  }, [combinedContent, itemCount]);

  const resetGame = () => {
    setGameType(null);
    setGameData([]);
    setError(null);
  };

  const renderGame = () => {
    if (isLoading) {
      return <div className="flex-grow flex items-center justify-center"><LoadingSpinner message={`Generating your ${gameType} game...`} /></div>;
    }

    switch (gameType) {
      case GameType.Quiz:
        return <QuizGame questions={gameData as QuizQuestion[]} onReset={resetGame} />;
      case GameType.Flashcards:
        return <FlashcardGame cards={gameData as Flashcard[]} onReset={resetGame} />;
      case GameType.FillInTheBlanks:
        return <FillInTheBlanksGame items={gameData as FillInTheBlank[]} onReset={resetGame} />;
       case GameType.WrittenTest:
        return <WrittenTestGame 
                    questions={gameData as WrittenTestQuestion[]} 
                    onReset={resetGame}
                    strictness={strictness}
                    durationInMinutes={duration}
                />;
      case GameType.ValencyTable:
        return <ValencyTableGame items={gameData as ValencyItem[]} onReset={resetGame} />;
      default:
        return (
          <GameSelection
            sources={sources}
            onAddSource={handleAddSource}
            onToggleSource={handleToggleSource}
            onRemoveSource={handleRemoveSource}
            onUpdateSource={handleUpdateSource}
            onStartGame={handleGameStart}
            isLoading={isLoading}
            error={error}
            clearError={() => setError(null)}
            itemCount={itemCount}
            setItemCount={setItemCount}
            strictness={strictness}
            setStrictness={setStrictness}
            duration={duration}
            setDuration={setDuration}
            subject={subject}
          />
        );
    }
  };

  return (
    <div className="flex flex-col h-full">
         <div className="flex-shrink-0 mb-4">
            <button onClick={onBackToHub} className="text-sky-400 hover:text-sky-300 transition-colors text-sm underline">
                &larr; Back to Main Hub
            </button>
        </div>
        <div className="flex-grow flex flex-col justify-center">
        {renderGame()}
        </div>
    </div>
  );
};

export default StudySection;
