import React, { useState, useRef, useEffect, useCallback } from 'react';
import { BriefcaseIcon, CoinsIcon, MaximizeIcon, MinimizeIcon, ShoppingCartIcon } from './IconComponents';
import TopDownShooter from './TopDownShooter';
import JobModal from './JobModal';
import ShopModal from './ShopModal';
import { PlayerUpgrades, WeaponType } from '../types';


interface GameSectionProps {
    onBackToHub: () => void;
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

const GameSection: React.FC<GameSectionProps> = ({ onBackToHub, coins, setCoins }) => {
    const [isJobModalOpen, setIsJobModalOpen] = useState(false);
    const [isShopModalOpen, setIsShopModalOpen] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const gameContainerRef = useRef<HTMLDivElement>(null);

    const [upgrades, setUpgrades] = useState<PlayerUpgrades>({
        playerSpeed: 3,
        maxHealth: 10,
        vampirism: 0,
        drones: 0,
        weapons: {
            [WeaponType.Pistol]: {
                level: 1,
                damage: 1,
                fireRate: 1000, // 1 shot/sec
                bulletSpeed: 10,
                pierce: 0,
            },
            [WeaponType.Shotgun]: {
                level: 1,
                damage: 2, // Per pellet
                fireRate: 2000, // 1 shot/2 sec
                pellets: 4,
                spread: 0.5,
                bulletSpeed: 8,
            },
            [WeaponType.MachineGun]: {
                level: 1,
                damage: 0.5,
                fireRate: 500, // 2 shots/sec
                bulletSpeed: 12,
            },
            [WeaponType.Katana]: {
                level: 1,
                damage: 1.5,
                fireRate: 1000, // 1 swing/sec
                range: 60, // Smaller radius
                arc: Math.PI / 4,
            }
        }
    });

    const gameControlsRef = useRef<{ eatFood: (type: 'normal' | 'worse') => void; } | null>(null);

    const registerGameControls = useCallback((controls: { eatFood: (type: 'normal' | 'worse') => void; }) => {
        gameControlsRef.current = controls;
    }, []);

    const handlePurchaseFood = (type: 'normal' | 'worse', cost: number) => {
        if (coins >= cost) {
            setCoins(prev => prev - cost);
            gameControlsRef.current?.eatFood(type);
        }
    };

    const toggleFullscreen = () => {
        if (!gameContainerRef.current) return;

        if (!document.fullscreenElement) {
            gameContainerRef.current.requestFullscreen().catch(err => {
                alert(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
            });
        } else {
            document.exitFullscreen();
        }
    };

     useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);
    
    return (
        <div className="flex flex-col h-full w-full relative">
            <div className="flex-shrink-0 mb-2 sm:mb-4 flex flex-wrap justify-between items-center gap-2 sm:gap-4">
                <button onClick={onBackToHub} className="text-sky-400 hover:text-sky-300 transition-colors text-sm underline">
                    &larr; Back to Main Hub
                </button>
                <div className="flex items-center gap-2 sm:gap-4">
                     <button 
                        onClick={toggleFullscreen}
                        className="p-2 bg-slate-700 hover:bg-sky-600 rounded-lg transition-colors"
                        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                    >
                        {isFullscreen ? <MinimizeIcon /> : <MaximizeIcon />}
                    </button>
                     <button 
                        onClick={() => setIsShopModalOpen(true)}
                        className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-yellow-600 rounded-lg transition-colors"
                    >
                        <ShoppingCartIcon /> <span className="hidden sm:inline">Shop</span>
                    </button>
                    <button 
                        onClick={() => setIsJobModalOpen(true)}
                        className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-green-600 rounded-lg transition-colors"
                    >
                        <BriefcaseIcon /> <span className="hidden sm:inline">Job Board</span>
                    </button>
                </div>
                <div className="flex items-center gap-2 p-2 bg-slate-900/50 rounded-lg">
                    <CoinsIcon />
                    <span className="text-lg font-bold text-yellow-400">{coins}</span>
                </div>
            </div>

            <div ref={gameContainerRef} className="flex-grow bg-slate-900 rounded-lg overflow-hidden relative border-2 border-slate-700">
                <TopDownShooter 
                    upgrades={upgrades}
                    isPaused={isJobModalOpen || isShopModalOpen}
                    registerGameControls={registerGameControls}
                />
            </div>

            {isJobModalOpen && (
                <JobModal 
                    onClose={() => setIsJobModalOpen(false)} 
                    addCoins={setCoins} 
                />
            )}

            {isShopModalOpen && (
                <ShopModal
                    onClose={() => setIsShopModalOpen(false)}
                    coins={coins}
                    setCoins={setCoins}
                    upgrades={upgrades}
                    setUpgrades={setUpgrades}
                    onPurchaseFood={handlePurchaseFood}
                />
            )}
        </div>
    );
};

export default GameSection;