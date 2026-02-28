import React, { useState, useRef, useEffect } from 'react';
import { ValencyItem } from '../types';

interface ValencyTableGameProps {
  items: ValencyItem[];
  onReset: () => void;
}

const ValencyTableGame: React.FC<ValencyTableGameProps> = ({ items, onReset }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [currentIndex]);

  if (items.length === 0) {
    return <div className="text-center text-slate-400">Loading valency table...</div>;
  }

  const currentItem = items[currentIndex];

  const parseAndSortAnswer = (answer: string): number[] => {
    return answer
      .split(',')
      .map(s => s.trim())
      .filter(s => s !== '')
      .map(s => parseInt(s.replace('+', ''), 10))
      .filter(n => !isNaN(n))
      .sort((a, b) => a - b);
  };
  
  const handleCheck = () => {
    if (!userAnswer.trim()) return;

    const userValencies = parseAndSortAnswer(userAnswer);
    const correctValencies = [...currentItem.correctValencies].sort((a, b) => a - b);

    const isCorrect = userValencies.length === correctValencies.length && userValencies.every((val, index) => val === correctValencies[index]);

    if (isCorrect) {
      setFeedback('correct');
      setScore(score + 1);
      setTimeout(() => {
        if (currentIndex < items.length - 1) {
          setCurrentIndex(currentIndex + 1);
          setUserAnswer('');
          setFeedback(null);
        } else {
          setCurrentIndex(currentIndex + 1); // Move to final screen
        }
      }, 1200);
    } else {
      setFeedback('incorrect');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserAnswer(e.target.value);
    if (feedback) setFeedback(null);
  }

  const getInputBorderColor = () => {
    if (feedback === 'correct') return 'border-green-500 ring-green-500';
    if (feedback === 'incorrect') return 'border-red-500 ring-red-500';
    return 'border-slate-600 focus:ring-sky-500 focus:border-sky-500';
  }

  if (currentIndex >= items.length) {
    return (
      <div className="text-center flex flex-col items-center justify-center space-y-4 animate-fade-in">
        <h2 className="text-3xl font-bold text-sky-400">Game Over!</h2>
        <p className="text-xl">Your Score: {score} / {items.length}</p>
        <button
          onClick={onReset}
          className="mt-6 px-6 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-colors"
        >
          Play Again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center h-full w-full animate-fade-in space-y-8">
      <div className="text-center">
        <p className="text-slate-400 mb-2">Element {currentIndex + 1} of {items.length}</p>
        <h2 className="text-4xl font-bold mb-2">{currentItem.elementName} ({currentItem.symbol})</h2>
        <p className="text-slate-300">Enter the common valencies, separated by commas (e.g., -1, 1, 3).</p>
      </div>
      <div className="w-full max-w-md">
        <input
          ref={inputRef}
          type="text"
          value={userAnswer}
          onChange={handleInputChange}
          onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
          placeholder="e.g., +2, +4"
          className={`w-full text-center text-lg p-2 bg-slate-900 border-2 rounded-md transition-colors ${getInputBorderColor()}`}
        />
      </div>
      <button
        onClick={handleCheck}
        disabled={feedback === 'correct'}
        className="px-8 py-3 bg-sky-600 hover:bg-sky-700 rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        Check Valencies
      </button>
      {feedback === 'incorrect' && <p className="text-red-400">Incorrect. The correct valencies are: {currentItem.correctValencies.join(', ')}</p>}
      {feedback === 'correct' && <p className="text-green-400">Correct!</p>}
    </div>
  );
};

export default ValencyTableGame;