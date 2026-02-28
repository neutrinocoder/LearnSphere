import React, { useState, useEffect, useRef } from 'react';
import { WrittenTestQuestion } from '../types';
import { gradeWrittenAnswer } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';
import { MicrophoneIcon } from './IconComponents';

// Fix: Add type definition for the Web Speech API's SpeechRecognition
interface SpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: (event: any) => void;
  onend: () => void;
  onerror: (event: any) => void;
}

interface WrittenTestGameProps {
  questions: WrittenTestQuestion[];
  onReset: () => void;
  strictness: 'Strict' | 'Medium' | 'Lenient';
  durationInMinutes: number;
}

interface TestResult {
    question: string;
    userAnswer: string;
    idealAnswer: string;
    isCorrect: boolean;
    feedback: string;
}

const WrittenTestGame: React.FC<WrittenTestGameProps> = ({ questions, onReset, strictness, durationInMinutes }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(durationInMinutes * 60);
  const [isGrading, setIsGrading] = useState(false);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; text: string } | null>(null);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  
  const [isRecording, setIsRecording] = useState(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    // Fix: Cast window to `any` to access browser-specific Speech Recognition APIs
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setSpeechRecognitionSupported(true);
      const recognition: SpeechRecognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setUserAnswer(prev => prev ? `${prev} ${transcript}` : transcript);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsRecording(false);
      };
      
      recognitionRef.current = recognition;
    }
  }, []);

  useEffect(() => {
    if (timeLeft <= 0 || currentIndex >= questions.length) {
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, currentIndex, questions.length]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [currentIndex]);

  const handleSubmit = async () => {
    if (!userAnswer.trim() || isGrading) return;
    setIsGrading(true);
    setFeedback(null);
    const result = await gradeWrittenAnswer(
      questions[currentIndex].question,
      questions[currentIndex].answer,
      userAnswer,
      strictness
    );
    
    setTestResults(prev => [...prev, {
        question: questions[currentIndex].question,
        userAnswer: userAnswer,
        idealAnswer: questions[currentIndex].answer,
        isCorrect: result.isCorrect,
        feedback: result.feedback,
    }]);

    setIsGrading(false);
    setFeedback({ isCorrect: result.isCorrect, text: result.feedback });
    if (result.isCorrect) {
      setScore((s) => s + 1);
    }
    setTimeout(goToNext, 4000);
  };
  
  const goToNext = () => {
    setFeedback(null);
    setUserAnswer('');
    setCurrentIndex(i => i + 1);
  }

  const handleToggleRecording = () => {
    if (!recognitionRef.current) return;
    if (isRecording) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
      setIsRecording(true);
    }
  }

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
  };

  if (questions.length === 0) {
    return <div className="text-center text-slate-400">Loading test...</div>;
  }

  const isGameOver = currentIndex >= questions.length || timeLeft <= 0;

  if (isGameOver) {
    return (
      <div className="text-center flex flex-col items-center justify-center space-y-4 animate-fade-in w-full">
        <h2 className="text-3xl font-bold text-sky-400">{timeLeft <= 0 ? "Time's Up!" : "Test Complete!"}</h2>
        <p className="text-xl">Your Final Score: {score} / {questions.length}</p>
        
        <div className="mt-8 w-full text-left">
            <h3 className="text-2xl font-bold mb-4 text-center">Test Review</h3>
            <div className="max-h-[50vh] overflow-y-auto p-2 bg-slate-900 rounded-lg border border-slate-700">
                <table className="w-full border-collapse">
                    <thead className="sticky top-0 bg-slate-900">
                        <tr>
                            <th className="p-3 border-b border-slate-600">Question</th>
                            <th className="p-3 border-b border-slate-600">Your Answer</th>
                            <th className="p-3 border-b border-slate-600">Result</th>
                            <th className="p-3 border-b border-slate-600">Ideal Answer & Feedback</th>
                        </tr>
                    </thead>
                    <tbody>
                        {testResults.map((result, index) => (
                            <tr key={index} className="bg-slate-800 hover:bg-slate-700/50">
                                <td className="p-3 border-b border-slate-700 align-top">{result.question}</td>
                                <td className="p-3 border-b border-slate-700 align-top">{result.userAnswer}</td>
                                <td className={`p-3 border-b border-slate-700 align-top font-bold text-center ${result.isCorrect ? 'text-green-400' : 'text-red-400'}`}>
                                    {result.isCorrect ? 'Correct' : 'Incorrect'}
                                </td>
                                <td className="p-3 border-b border-slate-700 align-top">
                                    <p className="font-semibold text-slate-300">Feedback:</p>
                                    <p className="mb-2 text-slate-400 italic">{result.feedback}</p>
                                    <p className="font-semibold text-slate-300">Ideal Answer:</p>
                                    <p className="text-slate-400">{result.idealAnswer}</p>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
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

  const currentQuestion = questions[currentIndex];

  return (
    <div className="flex flex-col w-full h-full animate-fade-in p-1 md:p-4">
      <div className="flex justify-between items-center mb-4 text-slate-400">
        <span>Question {currentIndex + 1} of {questions.length}</span>
        <span className={`font-bold text-lg ${timeLeft < 60 ? 'text-red-500' : ''}`}>{formatTime(timeLeft)}</span>
        <span>Score: {score}</span>
      </div>
      <h2 className="text-xl md:text-2xl font-semibold mb-6 text-slate-100">{currentQuestion.question}</h2>
      <div className="relative w-full flex-grow">
        <textarea
            ref={textareaRef}
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            disabled={isGrading || !!feedback}
            placeholder="Type or speak your answer here..."
            className="w-full h-full p-4 pr-14 bg-slate-900 border-2 border-slate-700 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-colors duration-200 resize-none"
        />
        {speechRecognitionSupported && (
            <button
                onClick={handleToggleRecording}
                disabled={isGrading || !!feedback}
                className={`absolute bottom-3 right-3 p-2 rounded-full transition-colors text-white disabled:opacity-50 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-sky-600 hover:bg-sky-500'}`}
                title={isRecording ? 'Stop Recording' : 'Start Recording'}
            >
                <MicrophoneIcon />
            </button>
        )}
      </div>
      <div className="mt-6 text-center h-24 flex flex-col justify-center items-center">
        {isGrading ? (
            <LoadingSpinner message="Grading your answer..." />
        ) : feedback ? (
            <div className={`p-4 rounded-lg w-full animate-fade-in ${feedback.isCorrect ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
                <p className="font-bold">{feedback.isCorrect ? 'Correct!' : 'Incorrect'}</p>
                <p>{feedback.text}</p>
            </div>
        ) : (
             <button
                onClick={handleSubmit}
                disabled={!userAnswer.trim()}
                className="px-8 py-3 bg-sky-600 hover:bg-sky-700 rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Submit Answer
            </button>
        )}
      </div>
    </div>
  );
};

export default WrittenTestGame;
