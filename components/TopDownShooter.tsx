import React, { useRef, useEffect } from 'react';
import { PlayerUpgrades } from '../types';
import useTopDownShooter from '../hooks/useTopDownShooter';
import { RefreshCwIcon } from './IconComponents';

interface TopDownShooterProps {
    upgrades: PlayerUpgrades;
    isPaused: boolean;
    registerGameControls: (controls: { eatFood: (type: 'normal' | 'worse') => void; }) => void;
}

const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
};

const TopDownShooter: React.FC<TopDownShooterProps> = ({ upgrades, isPaused, registerGameControls }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { gameState, restartGame, eatFood, currentWeapon } = useTopDownShooter(canvasRef, upgrades, isPaused);

    useEffect(() => {
        registerGameControls({ eatFood });
    }, [registerGameControls, eatFood]);

    return (
        <div className="w-full h-full relative">
            <canvas ref={canvasRef} className="w-full h-full" />
            <div className="absolute top-2 right-2 p-2 bg-black/50 rounded-md text-white font-mono pointer-events-none text-sm sm:text-base">
                <p>Score: {gameState.score}</p>
                <p>Wave: {gameState.wave}</p>
                <p>Health: {gameState.playerHealth} / {upgrades.maxHealth}</p>
                 {upgrades.drones > 0 && <p>Drones: {upgrades.drones}</p>}
            </div>
             <div className="absolute top-2 left-2 p-2 bg-black/50 rounded-md text-white font-mono pointer-events-none text-sm sm:text-base">
                <p>Weapon: {currentWeapon}</p>
                <p className="text-xs text-slate-400">(1-4 to switch)</p>
            </div>
            <div className="absolute bottom-2 left-2 p-2 bg-black/50 rounded-md text-white font-mono pointer-events-none text-sm">
                <p className={gameState.hungerTimeLeft < 30 ? 'text-red-400' : ''}>Hunger: {formatTime(gameState.hungerTimeLeft)}</p>
                {gameState.speedBoostTimeLeft > 0 && (
                    <p className="text-sky-300">Speed Boost: {formatTime(gameState.speedBoostTimeLeft)}</p>
                )}
            </div>
            {isPaused && !gameState.isGameOver && (
                 <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white">
                    <h2 className="text-5xl font-bold text-sky-400 animate-pulse">PAUSED</h2>
                </div>
            )}
            {gameState.isGameOver && (
                <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-white">
                    <h2 className="text-5xl font-bold text-red-500">GAME OVER</h2>
                    <p className="text-2xl mt-4">Final Score: {gameState.score}</p>
                     <button 
                        onClick={restartGame}
                        className="mt-8 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 rounded-lg font-semibold transition-colors flex items-center gap-2"
                    >
                        <RefreshCwIcon />
                        Play Again
                    </button>
                </div>
            )}
        </div>
    );
};

export default TopDownShooter;
