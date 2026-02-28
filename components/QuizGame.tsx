
import React, { useState } from 'react';
import { QuizQuestion } from '../types';

interface QuizGameProps {
  questions: QuizQuestion[];
  onReset: () => void;
}

const QuizGame: React.FC<QuizGameProps> = ({ questions, onReset }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswer = (option: string) => {
    if (isAnswered) return;

    setSelectedAnswer(option);
    setIsAnswered(true);

    if (option === currentQuestion.correctAnswer) {
      setScore(score + 1);
    }

    setTimeout(() => {
      setIsAnswered(false);
      setSelectedAnswer(null);
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }, 1500);
  };

  const getButtonClass = (option: string) => {
    if (!isAnswered) {
      return 'bg-slate-700 hover:bg-sky-700';
    }
    if (option === currentQuestion.correctAnswer) {
      return 'bg-green-600';
    }
    if (option === selectedAnswer) {
      return 'bg-red-600';
    }
    return 'bg-slate-700 opacity-50';
  };

  if (questions.length === 0) {
      return <div className="text-center text-slate-400">Loading questions...</div>;
  }
  
  if (currentQuestionIndex >= questions.length) {
    return (
      <div className="text-center flex flex-col items-center justify-center space-y-4 animate-fade-in">
        <h2 className="text-3xl font-bold text-sky-400">Quiz Complete!</h2>
        <p className="text-xl">Your Score: {score} / {questions.length}</p>
        <div className="w-full bg-slate-700 rounded-full h-4">
          <div
            className="bg-gradient-to-r from-sky-500 to-indigo-500 h-4 rounded-full"
            style={{ width: `${(score / questions.length) * 100}%` }}
          ></div>
        </div>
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
    <div className="flex flex-col w-full animate-fade-in">
      <div className="mb-4 text-slate-400">
        Question {currentQuestionIndex + 1} of {questions.length}
      </div>
      <h2 className="text-2xl font-semibold mb-6">{currentQuestion.question}</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {currentQuestion.options.map((option, index) => (
          <button
            key={index}
            onClick={() => handleAnswer(option)}
            disabled={isAnswered}
            className={`p-4 rounded-lg text-left transition-all duration-300 ${getButtonClass(option)}`}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuizGame;
