import React, { useState } from 'react';
import { JobQuestion, GameType, WrittenTestQuestion } from '../types';
import { generateSingleQuestion, gradeWrittenAnswer } from '../services/geminiService';
import LoadingSpinner from './LoadingSpinner';
import { biologyContent, chemistryContent } from '../content/studyContent';

interface JobModalProps {
    onClose: () => void;
    addCoins: React.Dispatch<React.SetStateAction<number>>;
}

const JobModal: React.FC<JobModalProps> = ({ onClose, addCoins }) => {
    const [subject, setSubject] = useState<'biology' | 'chemistry'>('biology');
    const [question, setQuestion] = useState<JobQuestion | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isGrading, setIsGrading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [feedback, setFeedback] = useState<{ correct: boolean, message: string } | null>(null);

    const fetchQuestion = async (type: GameType.Quiz | GameType.WrittenTest | GameType.Essay) => {
        setIsLoading(true);
        setError(null);
        setQuestion(null);
        setFeedback(null);
        setUserAnswer('');
        try {
            const content = subject === 'biology' ? biologyContent : chemistryContent;
            const q = await generateSingleQuestion(content, type);
            setQuestion(q);
        } catch (err) {
            setError('Could not fetch a question. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleQuizAnswer = (option: string) => {
        if (feedback) return;
        const isCorrect = option === (question as JobQuestion & { type: GameType.Quiz }).correctAnswer;
        const reward = isCorrect ? 2 : 0;
        setFeedback({ correct: isCorrect, message: isCorrect ? `Correct! You earned ${reward} coins.` : `Incorrect. The correct answer was: ${(question as JobQuestion & { type: GameType.Quiz }).correctAnswer}` });
        if(isCorrect) addCoins(prev => prev + reward);
    };

    const handleSubmitAnswer = async () => {
        if (!question || feedback || !userAnswer.trim()) return;

        if (question.type === GameType.WrittenTest || question.type === GameType.Essay) {
            setIsGrading(true);
            
            const strictness = question.type === GameType.WrittenTest ? 'Lenient' : 'Medium';
            const baseReward = question.type === GameType.WrittenTest ? 5 : 20;

            const result = await gradeWrittenAnswer(
                question.question, 
                (question as WrittenTestQuestion).answer, 
                userAnswer, 
                strictness
            );

            const reward = result.isCorrect ? baseReward : 0;
            if (result.isCorrect) {
                addCoins(prev => prev + reward);
            }
            
            setFeedback({ correct: result.isCorrect, message: `${result.feedback} You earned ${reward} coins.` });
            setIsGrading(false);
        }
    };

    const renderQuestion = () => {
        if (error) return <p className="text-red-400 text-center">{error}</p>;
        if (!question) return <p className="text-center text-slate-400">Select a job type to get a question.</p>;

        if (question.type === GameType.Quiz) {
            return (
                <div className="animate-fade-in w-full">
                    <p className="text-lg font-semibold mb-4">{question.question}</p>
                    <div className="grid grid-cols-1 gap-2">
                        {question.options.map(opt => (
                            <button
                                key={opt}
                                onClick={() => handleQuizAnswer(opt)}
                                disabled={!!feedback}
                                className={`p-3 rounded-lg text-left w-full transition-colors ${!feedback ? 'bg-slate-600 hover:bg-sky-700' : (opt === question.correctAnswer ? 'bg-green-600' : 'bg-slate-600 opacity-60')}`}
                            >
                                {opt}
                            </button>
                        ))}
                    </div>
                </div>
            );
        }

        if (question.type === GameType.WrittenTest || question.type === GameType.Essay) {
            const isEssay = question.type === GameType.Essay;
            return (
                <div className="animate-fade-in w-full flex flex-col">
                    <p className="text-lg font-semibold mb-4">{question.question}</p>
                    <textarea
                        value={userAnswer}
                        onChange={(e) => setUserAnswer(e.target.value)}
                        disabled={!!feedback || isGrading}
                        placeholder={isEssay ? "Your detailed essay answer..." : "Your one-sentence answer..."}
                        className={`w-full p-2 bg-slate-900 border border-slate-600 rounded-md resize-none ${isEssay ? 'h-48' : 'h-24'}`}
                    />
                    <div className="mt-4 h-10 flex items-center justify-center">
                        {isGrading ? (
                             <LoadingSpinner message="Grading answer..." />
                        ) : (
                             <button onClick={handleSubmitAnswer} disabled={!!feedback || !userAnswer.trim()} className="px-4 py-2 bg-sky-600 hover:bg-sky-700 rounded-lg disabled:opacity-50">Submit</button>
                        )}
                    </div>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4 z-10" onClick={onClose}>
            <div className="bg-slate-800 rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-green-400">Job Board</h2>
                    <button onClick={onClose} className="text-2xl">&times;</button>
                </div>
                
                <div className="flex justify-center gap-4 mb-4 border-b border-slate-700 pb-4">
                    <button 
                        onClick={() => setSubject('biology')}
                        className={`px-4 py-2 rounded-lg transition-colors text-sm font-semibold ${subject === 'biology' ? 'bg-sky-600 text-white' : 'bg-slate-700 hover:bg-slate-600'}`}
                    >
                        Biology Jobs
                    </button>
                    <button 
                        onClick={() => setSubject('chemistry')}
                        className={`px-4 py-2 rounded-lg transition-colors text-sm font-semibold ${subject === 'chemistry' ? 'bg-green-600 text-white' : 'bg-slate-700 hover:bg-slate-600'}`}
                    >
                        Chemistry Jobs
                    </button>
                </div>

                <div className="flex justify-center flex-wrap gap-4 mb-4">
                    <button onClick={() => fetchQuestion(GameType.Quiz)} disabled={isLoading} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg disabled:opacity-50">Quick Question (2 Coins)</button>
                    <button onClick={() => fetchQuestion(GameType.WrittenTest)} disabled={isLoading} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg disabled:opacity-50">Written Question (5 Coins)</button>
                    <button onClick={() => fetchQuestion(GameType.Essay)} disabled={isLoading} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg disabled:opacity-50">Essay (20 Coins)</button>
                </div>
                <div className="flex-grow p-4 bg-slate-900/50 rounded-lg min-h-[200px] flex items-center justify-center">
                    {isLoading && !isGrading ? <LoadingSpinner message="Getting a job for you..." /> : renderQuestion()}
                </div>
                {feedback && (
                    <div className={`mt-4 p-3 rounded-lg text-center animate-fade-in ${feedback.correct ? 'bg-green-900/50 text-green-300' : 'bg-red-900/50 text-red-300'}`}>
                        {feedback.message}
                    </div>
                )}
            </div>
        </div>
    );
};

export default JobModal;