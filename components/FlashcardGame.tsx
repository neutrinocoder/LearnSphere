
import React, { useState } from 'react';
import { Flashcard } from '../types';
import { ArrowLeftIcon, ArrowRightIcon } from './IconComponents';

interface FlashcardGameProps {
  cards: Flashcard[];
  onReset: () => void;
}

const FlashcardGame: React.FC<FlashcardGameProps> = ({ cards, onReset }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
       setCurrentIndex((prev) => (prev + 1) % cards.length);
    }, 150);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
        setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length);
    }, 150);
  };
  
  if (cards.length === 0) {
      return <div className="text-center text-slate-400">Loading flashcards...</div>;
  }

  const card = cards[currentIndex];

  return (
    <div className="flex flex-col items-center justify-between h-full animate-fade-in">
        <div className="w-full text-center">
            <h2 className="text-3xl font-bold text-sky-400">Flashcards</h2>
            <p className="text-slate-400">Click the card to flip it</p>
        </div>
      
      <div 
        className={`flashcard w-full max-w-lg h-64 perspective-1000 my-6 ${isFlipped ? 'flipped' : ''}`}
        onClick={() => setIsFlipped(!isFlipped)}
        >
        <div className="flashcard-inner relative w-full h-full">
          <div className="flashcard-front absolute w-full h-full bg-slate-700 rounded-lg flex items-center justify-center p-6 text-center shadow-lg">
            <p className="text-2xl font-semibold">{card.term}</p>
          </div>
          <div className="flashcard-back absolute w-full h-full bg-sky-800 rounded-lg flex items-center justify-center p-6 text-center shadow-lg">
            <p className="text-lg">{card.definition}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between w-full max-w-lg">
        <button onClick={handlePrev} className="p-3 bg-slate-700 hover:bg-slate-600 rounded-full transition-colors">
            <ArrowLeftIcon />
        </button>
        <div className="text-slate-400 font-medium">
          {currentIndex + 1} / {cards.length}
        </div>
        <button onClick={handleNext} className="p-3 bg-slate-700 hover:bg-slate-600 rounded-full transition-colors">
            <ArrowRightIcon />
        </button>
      </div>
      
      <button
          onClick={onReset}
          className="mt-8 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-colors"
        >
          Back to Menu
      </button>
    </div>
  );
};

export default FlashcardGame;
