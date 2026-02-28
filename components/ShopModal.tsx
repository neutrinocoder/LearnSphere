import React, { useState } from 'react';
import { PlayerUpgrades, WeaponType, WeaponStats } from '../types';

interface ShopModalProps {
    onClose: () => void;
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
    upgrades: PlayerUpgrades;
    setUpgrades: React.Dispatch<React.SetStateAction<PlayerUpgrades>>;
    onPurchaseFood: (type: 'normal' | 'worse', cost: number) => void;
}

interface UpgradeItem {
    id: keyof Omit<PlayerUpgrades, 'unlockedWeapons' | 'vampirism' | 'drones' | 'weapons'>;
    name: string;
    description: string;
    cost: (currentLevel: number) => number;
    effect: (currentLevel: number) => number;
}

const playerUpgradeItems: UpgradeItem[] = [
    {
        id: 'playerSpeed',
        name: 'Player Speed',
        description: 'Increases your movement speed.',
        cost: (currentValue) => Math.floor(30 * Math.pow(1.6, (currentValue - 3) * 2)),
        effect: (currentValue) => currentValue + 0.5,
    },
    {
        id: 'maxHealth',
        name: 'Max Health',
        description: 'Increases your maximum health.',
        cost: (currentValue) => Math.floor(25 * Math.pow(1.7, (currentValue - 10) / 2)),
        effect: (currentValue) => currentValue + 2,
    }
];

const MAX_DRONES = 3;


const WeaponUpgradePanel: React.FC<{
    weaponType: WeaponType;
    upgrades: PlayerUpgrades;
    setUpgrades: React.Dispatch<React.SetStateAction<PlayerUpgrades>>;
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}> = ({ weaponType, upgrades, setUpgrades, coins, setCoins }) => {
    const [isOpen, setIsOpen] = useState(false);
    const weaponStats = upgrades.weapons[weaponType];

    const handlePurchase = (
        stat: keyof WeaponStats, 
        costFormula: (level: number) => number, 
        effect: (current: any) => any,
        maxLevel?: number
    ) => {
        const cost = costFormula(weaponStats.level);
        if (coins >= cost && (!maxLevel || weaponStats.level < maxLevel)) {
            setCoins(c => c - cost);
            setUpgrades(prev => {
                const newStats = { ...prev.weapons[weaponType] };
                (newStats[stat] as any) = effect(newStats[stat]);
                newStats.level += 1;
                return {
                    ...prev,
                    weapons: {
                        ...prev.weapons,
                        [weaponType]: newStats,
                    }
                }
            });
        }
    };

    const renderUpgradeButton = (
        label: string,
        stat: keyof WeaponStats,
        costFormula: (level: number) => number,
        effect: (current: any) => any,
        displayValue: string,
        maxLevel?: number
    ) => {
        const cost = costFormula(weaponStats.level);
        const canAfford = coins >= cost;
        const isMaxed = maxLevel && weaponStats.level >= maxLevel;

        return (
            <div className="flex justify-between items-center text-sm">
                <div>
                    <p className="font-semibold">{label}</p>
                    <p className="text-xs text-slate-400">Current: {displayValue}</p>
                </div>
                <button
                    onClick={() => handlePurchase(stat, costFormula, effect, maxLevel)}
                    disabled={!canAfford || isMaxed}
                    className="px-3 py-1 bg-sky-600 hover:bg-sky-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed text-xs"
                >
                    {isMaxed ? 'Maxed' : `Upgr (${cost})`}
                </button>
            </div>
        );
    }
    
    return (
        <div className="bg-slate-700 rounded-lg">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full p-3 text-left flex justify-between items-center">
                <h4 className="font-bold text-lg">{weaponType}</h4>
                <span className="text-sm font-mono bg-slate-800 px-2 py-1 rounded">Lvl {weaponStats.level}</span>
            </button>
            {isOpen && (
                <div className="p-3 border-t border-slate-600 space-y-3 animate-fade-in">
                   {weaponType === WeaponType.Pistol && <>
                       {renderUpgradeButton('Damage', 'damage', (l) => 20 * Math.floor(Math.pow(1.3, l)), (c) => c + 0.5, weaponStats.damage.toFixed(1))}
                       {renderUpgradeButton('Fire Rate', 'fireRate', (l) => 25 * Math.floor(Math.pow(1.3, l)), (c) => Math.max(100, c * 0.92), `${(1000 / weaponStats.fireRate).toFixed(2)}/s`)}
                       {renderUpgradeButton('Bullet Speed', 'bulletSpeed', (l) => 50 * Math.floor(Math.pow(1.4, l)), (c) => c + 2, (weaponStats.bulletSpeed ?? 10).toFixed(0))}
                       {renderUpgradeButton('Piercing', 'pierce', (l) => 100 * Math.floor(Math.pow(1.8, l)), (c) => (c ?? 0) + 1, (weaponStats.pierce ?? 0).toString())}
                   </>}
                   {weaponType === WeaponType.Shotgun && <>
                       {renderUpgradeButton('Dmg / Pellet', 'damage', (l) => 30 * Math.floor(Math.pow(1.4, l)), (c) => c + 0.5, weaponStats.damage.toFixed(1))}
                       {renderUpgradeButton('Fire Rate', 'fireRate', (l) => 40 * Math.floor(Math.pow(1.4, l)), (c) => Math.max(500, c * 0.9), `${(1000 / weaponStats.fireRate).toFixed(2)}/s`)}
                       {renderUpgradeButton('More Pellets', 'pellets', (l) => 120 * Math.floor(Math.pow(1.6, l)), (c) => (c ?? 4) + 1, (weaponStats.pellets ?? 4).toString())}
                       {renderUpgradeButton('Tighter Spread', 'spread', (l) => 80 * Math.floor(Math.pow(1.5, l)), (c) => Math.max(0.1, (c ?? 0.5) * 0.9), (weaponStats.spread ?? 0.5).toFixed(2) + ' rad')}
                   </>}
                   {weaponType === WeaponType.MachineGun && <>
                       {renderUpgradeButton('Damage', 'damage', (l) => 15 * Math.floor(Math.pow(1.3, l)), (c) => c + 0.2, weaponStats.damage.toFixed(2))}
                       {renderUpgradeButton('Fire Rate', 'fireRate', (l) => 35 * Math.floor(Math.pow(1.3, l)), (c) => Math.max(50, c * 0.93), `${(1000 / weaponStats.fireRate).toFixed(2)}/s`)}
                       {renderUpgradeButton('Bullet Speed', 'bulletSpeed', (l) => 75 * Math.floor(Math.pow(1.4, l)), (c) => (c ?? 12) + 1.5, (weaponStats.bulletSpeed ?? 12).toFixed(1))}
                   </>}
                   {weaponType === WeaponType.Katana && <>
                        {renderUpgradeButton('Damage', 'damage', (l) => 35 * Math.floor(Math.pow(1.4, l)), (c) => c + 1, weaponStats.damage.toFixed(1))}
                        {renderUpgradeButton('Swing Speed', 'fireRate', (l) => 45 * Math.floor(Math.pow(1.4, l)), (c) => Math.max(200, c * 0.91), `${(1000 / weaponStats.fireRate).toFixed(2)}/s`)}
                        {renderUpgradeButton('Swing Range', 'range', (l) => 100 * Math.floor(Math.pow(1.5, l)), (c) => (c ?? 60) + 8, (weaponStats.range ?? 60).toFixed(0))}
                        {renderUpgradeButton('Swing Arc', 'arc', (l) => 120 * Math.floor(Math.pow(1.5, l)), (c) => Math.min(Math.PI * 2, (c ?? Math.PI/4) + Math.PI/16), ((weaponStats.arc ?? Math.PI/4) * 180 / Math.PI).toFixed(0) + '°')}
                   </>}
                </div>
            )}
        </div>
    )
}


const ShopModal: React.FC<ShopModalProps> = ({ onClose, coins, setCoins, upgrades, setUpgrades, onPurchaseFood }) => {

    const handlePurchasePlayerUpgrade = (item: UpgradeItem) => {
        const currentVal = upgrades[item.id];
        const itemCost = item.cost(currentVal);
        if (coins >= itemCost) {
            setCoins(coins - itemCost);
            setUpgrades(prev => ({
                ...prev,
                [item.id]: item.effect(currentVal)
            }));
        }
    };

    const handlePurchaseVampirism = () => {
        const cost = 150 + upgrades.vampirism * 100;
        if (coins >= cost) {
            setCoins(prev => prev - cost);
            setUpgrades(prev => ({...prev, vampirism: prev.vampirism + 1}));
        }
    }

    const handlePurchaseDrone = () => {
        const cost = 250 + upgrades.drones * 150;
        if (coins >= cost && upgrades.drones < MAX_DRONES) {
            setCoins(prev => prev - cost);
            setUpgrades(prev => ({...prev, drones: prev.drones + 1}));
        }
    }
    
    return (
        <div className="absolute inset-0 bg-black/60 flex items-center justify-center p-4 z-10" onClick={onClose}>
            <div className="bg-slate-800 rounded-lg shadow-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                 <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-bold text-yellow-400">Upgrade Shop</h2>
                    <button onClick={onClose} className="text-2xl">&times;</button>
                </div>
                <p className="mb-4 text-lg">Your coins: <span className="font-bold text-yellow-400">{coins}</span></p>

                <div className="border-b border-slate-600 pb-4 mb-4">
                    <h3 className="text-xl font-bold text-center mb-2">Player Upgrades</h3>
                    <div className="space-y-4">
                        {playerUpgradeItems.map(item => {
                            const currentVal = upgrades[item.id];
                            const itemCost = item.cost(currentVal);
                            const canAfford = coins >= itemCost;
                            return (
                                <div key={item.id} className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                                    <div>
                                        <h3 className="font-bold text-lg">{item.name}</h3>
                                        <p className="text-sm text-slate-400">{item.description}</p>
                                        <p className="text-xs text-slate-300 mt-1">
                                            Current: {item.id === 'playerSpeed' ? currentVal.toFixed(1) : currentVal}
                                        </p>
                                    </div>
                                    <button 
                                        onClick={() => handlePurchasePlayerUpgrade(item)}
                                        disabled={!canAfford}
                                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        Upgrade ({itemCost} coins)
                                    </button>
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className="border-b border-slate-600 pb-4 mb-4">
                    <h3 className="text-xl font-bold text-center mb-2">Weapon Upgrades</h3>
                    <div className="space-y-2">
                        {(Object.keys(WeaponType) as Array<keyof typeof WeaponType>).map(key => (
                           <WeaponUpgradePanel
                                key={key}
                                weaponType={WeaponType[key]}
                                upgrades={upgrades}
                                setUpgrades={setUpgrades}
                                coins={coins}
                                setCoins={setCoins}
                            />
                        ))}
                    </div>
                </div>


                <div className="border-b border-slate-600 my-4 pt-4 pb-4">
                    <h3 className="text-xl font-bold text-center mb-2">Special Upgrades</h3>
                    <div className="space-y-4">
                         <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                            <div>
                                <h3 className="font-bold text-lg">Vampirism</h3>
                                <p className="text-sm text-slate-400">Heal when you defeat an enemy.</p>
                                <p className="text-xs text-slate-300 mt-1">Current: +{upgrades.vampirism} HP / kill</p>
                            </div>
                             <button 
                                onClick={handlePurchaseVampirism}
                                disabled={coins < (150 + upgrades.vampirism * 100)}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Upgrade ({150 + upgrades.vampirism * 100} coins)
                            </button>
                         </div>
                         <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                             <div>
                                <h3 className="font-bold text-lg">Helper Drone</h3>
                                <p className="text-sm text-slate-400">An autonomous drone that fights for you.</p>
                                <p className="text-xs text-slate-300 mt-1">Current: {upgrades.drones} / {MAX_DRONES}</p>
                            </div>
                             <button 
                                onClick={handlePurchaseDrone}
                                disabled={coins < (250 + upgrades.drones * 150) || upgrades.drones >= MAX_DRONES}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {upgrades.drones >= MAX_DRONES ? 'Maxed Out' : `Buy (${250 + upgrades.drones * 150} coins)`}
                            </button>
                         </div>
                    </div>
                </div>

                <div>
                    <h3 className="text-xl font-bold text-center mb-2">Consumables</h3>
                    <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg mb-2">
                        <div>
                            <h3 className="font-bold text-lg">Sustenance Pack</h3>
                            <p className="text-sm text-slate-400">Restore health, 2min hunger, 30s speed.</p>
                        </div>
                        <button 
                            onClick={() => onPurchaseFood('normal', 20)}
                            disabled={coins < 20}
                            className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Buy (20 coins)
                        </button>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-slate-700 rounded-lg">
                        <div>
                            <h3 className="font-bold text-lg">Quick Snack</h3>
                            <p className="text-sm text-slate-400">Restore health, 1min hunger.</p>
                        </div>
                        <button 
                            onClick={() => onPurchaseFood('worse', 10)}
                            disabled={coins < 10}
                            className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Buy (10 coins)
                        </button>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default ShopModal;