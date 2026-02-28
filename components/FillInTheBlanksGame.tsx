
import React, { useState, useRef, useEffect } from 'react';
import { FillInTheBlank } from '../types';

interface FillInTheBlanksGameProps {
  items: FillInTheBlank[];
  onReset: () => void;
}

const FillInTheBlanksGame: React.FC<FillInTheBlanksGameProps> = ({ items, onReset }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [score, setScore] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentItem = items[currentIndex];

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [currentIndex]);
  
  const handleCheck = () => {
    if (!userAnswer.trim()) return;

    if (userAnswer.trim().toLowerCase() === currentItem.answer.toLowerCase()) {
      setFeedback('correct');
      setScore(score + 1);
      setTimeout(() => {
        if(currentIndex < items.length - 1) {
            setCurrentIndex(currentIndex + 1);
            setUserAnswer('');
            setFeedback(null);
        } else {
            setCurrentIndex(currentIndex + 1); // Move to final screen
        }
      }, 1000);
    } else {
      setFeedback('incorrect');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUserAnswer(e.target.value);
    if(feedback) setFeedback(null);
  }

  const getInputBorderColor = () => {
    if (feedback === 'correct') return 'border-green-500 ring-green-500';
    if (feedback === 'incorrect') return 'border-red-500 ring-red-500';
    return 'border-slate-600 focus:ring-sky-500 focus:border-sky-500';
  }

  if (items.length === 0) {
      return <div className="text-center text-slate-400">Loading sentences...</div>;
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

  const sentenceParts = currentItem.sentence.split('___');

  return (
    <div className="flex flex-col items-center justify-center h-full w-full animate-fade-in space-y-8">
      <div className="text-center">
        <p className="text-slate-400 mb-2">Sentence {currentIndex + 1} of {items.length}</p>
        <p className="text-xl md:text-2xl leading-relaxed">
            {sentenceParts[0]}
            <input
              ref={inputRef}
              type="text"
              value={userAnswer}
              onChange={handleInputChange}
              onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
              className={`inline-block w-48 mx-2 p-1 text-center bg-slate-900 border-2 rounded-md transition-colors ${getInputBorderColor()}`}
            />
            {sentenceParts[1]}
        </p>
      </div>
      <button
        onClick={handleCheck}
        disabled={feedback === 'correct'}
        className="px-8 py-3 bg-sky-600 hover:bg-sky-700 rounded-lg font-semibold transition-colors disabled:opacity-50"
      >
        Check Answer
      </button>
      {feedback === 'incorrect' && <p className="text-red-400">Not quite, try again!</p>}
      {feedback === 'correct' && <p className="text-green-400">Correct!</p>}
    </div>
  );
};

export default FillInTheBlanksGame;
