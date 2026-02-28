import React, { useEffect, useState, useRef, useCallback } from 'react';
import { PlayerUpgrades, WeaponType } from '../types';

// --- ENTITY AND GAME STATE TYPES ---
interface Entity {
    x: number;
    y: number;
    radius: number;
}
interface Player extends Entity {}
interface Bullet extends Entity {
    vx: number;
    vy: number;
    damage: number;
    isPlayerBullet: boolean;
    pierceLeft: number;
    hitEnemies: Set<Enemy>;
}
enum EnemyType { Grunt, Tank, Shooter, Rusher }
interface Enemy extends Entity {
    type: EnemyType;
    health: number;
    maxHealth: number;
    speed: number;
    shootCooldown?: number;
    lastShotTime?: number;
}
interface KatanaSlash {
    x: number; y: number; angle: number; range: number; arc: number; endTime: number; hitEnemies: Set<Enemy>; damage: number;
}
interface Drone {
    x: number;
    y: number;
    lastShotTime: number;
}
interface GameState {
    playerHealth: number; score: number; wave: number; isGameOver: boolean; hungerTimeLeft: number; speedBoostTimeLeft: number;
}

// --- THE HOOK ---
const useTopDownShooter = (
    canvasRef: React.RefObject<HTMLCanvasElement>,
    upgrades: PlayerUpgrades,
    isPaused: boolean,
) => {
    // --- STATE AND REFS ---
    const [gameState, setGameState] = useState<GameState>({
        playerHealth: 10, score: 0, wave: 1, isGameOver: false, hungerTimeLeft: 120, speedBoostTimeLeft: 0,
    });
    const [currentWeapon, setCurrentWeapon] = useState<WeaponType>(WeaponType.Pistol);
    const currentWeaponRef = useRef(currentWeapon);
    const upgradesRef = useRef(upgrades);
    useEffect(() => { 
        currentWeaponRef.current = currentWeapon;
        upgradesRef.current = upgrades;
    }, [currentWeapon, upgrades]);

    const playerRef = useRef<Player>({ x: 0, y: 0, radius: 15 });
    const playerHealthRef = useRef(upgrades.maxHealth);
    const bulletsRef = useRef<Bullet[]>([]);
    const enemiesRef = useRef<Enemy[]>([]);
    const dronesRef = useRef<Drone[]>([]);
    const keysPressedRef = useRef<Record<string, boolean>>({});
    const mousePosRef = useRef({ x: 0, y: 0 });
    const lastShotTimeRef = useRef(0);
    const animationFrameId = useRef<number>(0);
    const isPausedRef = useRef(isPaused);
    
    const lastMealTimeRef = useRef(0);
    const hungerDurationRef = useRef(120 * 1000);
    const speedBoostEndTimeRef = useRef(0);
    const lastHungerDamageTimeRef = useRef(0);
    const katanaSlashRef = useRef<KatanaSlash | null>(null);

    // --- GAME ACTIONS ---
    const eatFood = useCallback((type: 'normal' | 'worse') => {
        if (gameState.isGameOver) return;
        playerHealthRef.current = Math.min(upgrades.maxHealth, playerHealthRef.current + 5);
        lastMealTimeRef.current = Date.now();
        if (type === 'normal') {
            hungerDurationRef.current = 120 * 1000;
            speedBoostEndTimeRef.current = Date.now() + 30 * 1000;
        } else {
            hungerDurationRef.current = 60 * 1000;
            speedBoostEndTimeRef.current = 0;
        }
    }, [upgrades.maxHealth, gameState.isGameOver]);

    const spawnEnemies = useCallback((wave: number) => {
        const newEnemies: Enemy[] = [];
        const canvas = canvasRef.current;
        if (!canvas || canvas.width === 0) return;
        
        const enemyCount = 3 + wave * 2;
        for (let i = 0; i < enemyCount; i++) {
            const side = Math.floor(Math.random() * 4);
            let x, y;
            if (side === 0) { x = Math.random() * canvas.width; y = -30; } 
            else if (side === 1) { x = canvas.width + 30; y = Math.random() * canvas.height; }
            else if (side === 2) { x = Math.random() * canvas.width; y = canvas.height + 30; } 
            else { x = -30; y = Math.random() * canvas.height; }

            let type = EnemyType.Grunt;
            if (wave > 2 && Math.random() < 0.2) type = EnemyType.Rusher;
            if (wave > 4 && Math.random() < 0.15) type = EnemyType.Tank;
            if (wave > 6 && Math.random() < 0.1) type = EnemyType.Shooter;

            switch(type) {
                case EnemyType.Rusher:
                    newEnemies.push({ x, y, radius: 12, health: 2, maxHealth: 2, speed: 2.5, type });
                    break;
                case EnemyType.Tank:
                    newEnemies.push({ x, y, radius: 25, health: 10, maxHealth: 10, speed: 0.8, type });
                    break;
                case EnemyType.Shooter:
                    newEnemies.push({ x, y, radius: 15, health: 3, maxHealth: 3, speed: 1, type, shootCooldown: 2000, lastShotTime: Date.now() });
                    break;
                default: // Grunt
                    newEnemies.push({ x, y, radius: 18, health: 3, maxHealth: 3, speed: 1.5, type });
            }
        }
        enemiesRef.current = [...enemiesRef.current, ...newEnemies];
    }, [canvasRef]);

    const restartGame = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        lastMealTimeRef.current = Date.now();
        playerHealthRef.current = upgrades.maxHealth;
        setGameState({
            playerHealth: upgrades.maxHealth, score: 0, wave: 1, isGameOver: false, hungerTimeLeft: 120, speedBoostTimeLeft: 0,
        });
        playerRef.current = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2, radius: 15 };
        bulletsRef.current = [];
        enemiesRef.current = [];
        spawnEnemies(1);
    }, [canvasRef, spawnEnemies, upgrades.maxHealth]);
    
    useEffect(() => { isPausedRef.current = isPaused; }, [isPaused]);

    // Sync drones with upgrades
    useEffect(() => {
        const currentDrones = dronesRef.current.length;
        if (currentDrones < upgrades.drones) {
            const newDrones = [];
            for (let i = 0; i < upgrades.drones - currentDrones; i++) {
                newDrones.push({ x: playerRef.current.x, y: playerRef.current.y, lastShotTime: 0 });
            }
            dronesRef.current = [...dronesRef.current, ...newDrones];
        } else if (currentDrones > upgrades.drones) {
            dronesRef.current = dronesRef.current.slice(0, upgrades.drones);
        }
    }, [upgrades.drones]);


    // --- MAIN GAME LOOP ---
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;
        
        const initCanvas = () => {
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
                canvas.width = rect.width * dpr;
                canvas.height = rect.height * dpr;
                ctx.scale(dpr, dpr);
            }
        };

        const gameLoop = () => {
            if (!canvasRef.current || gameState.isGameOver) {
                if(animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
                return;
            }

            if (isPausedRef.current) {
                // Keep game loop running for pause screen animation, but don't update game logic
            } else {
                // --- UPDATE LOGIC ---
                const now = Date.now();
                let newScore = gameState.score;
                
                // Hunger & Buffs
                const hungerTimeLeft = Math.max(0, (hungerDurationRef.current - (now - lastMealTimeRef.current)) / 1000);
                if (hungerTimeLeft < 30 && now - lastHungerDamageTimeRef.current > 5000) {
                     playerHealthRef.current = Math.max(0, playerHealthRef.current - 1);
                     lastHungerDamageTimeRef.current = now;
                }

                const speedBoostTimeLeft = Math.max(0, (speedBoostEndTimeRef.current - now) / 1000);

                // Player Movement
                const playerSpeed = upgradesRef.current.playerSpeed * (speedBoostTimeLeft > 0 ? 1.5 : 1);
                if (keysPressedRef.current['w'] || keysPressedRef.current['arrowup']) playerRef.current.y -= playerSpeed;
                if (keysPressedRef.current['s'] || keysPressedRef.current['arrowdown']) playerRef.current.y += playerSpeed;
                if (keysPressedRef.current['a'] || keysPressedRef.current['arrowleft']) playerRef.current.x -= playerSpeed;
                if (keysPressedRef.current['d'] || keysPressedRef.current['arrowright']) playerRef.current.x += playerSpeed;
                playerRef.current.x = Math.max(0, Math.min(canvas.clientWidth, playerRef.current.x));
                playerRef.current.y = Math.max(0, Math.min(canvas.clientHeight, playerRef.current.y));
                
                // Shooting (for auto weapons)
                const weaponStats = upgradesRef.current.weapons[currentWeaponRef.current];
                if (currentWeaponRef.current === WeaponType.MachineGun && keysPressedRef.current['mouse0'] && now - lastShotTimeRef.current > weaponStats.fireRate) {
                    const angle = Math.atan2(mousePosRef.current.y - playerRef.current.y, mousePosRef.current.x - playerRef.current.x);
                    bulletsRef.current.push({ x: playerRef.current.x, y: playerRef.current.y, radius: 4, vx: Math.cos(angle) * (weaponStats.bulletSpeed ?? 10), vy: Math.sin(angle) * (weaponStats.bulletSpeed ?? 10), damage: weaponStats.damage, isPlayerBullet: true, pierceLeft: weaponStats.pierce ?? 0, hitEnemies: new Set() });
                    lastShotTimeRef.current = now;
                }

                // Update Bullets
                bulletsRef.current.forEach(b => { b.x += b.vx; b.y += b.vy; });
                
                // Update Drones and shoot
                const DRONE_ORBIT_RADIUS = 60;
                const DRONE_FIRE_RATE = 1500;
                const DRONE_RANGE = 400;
                dronesRef.current.forEach((drone, i) => {
                    const angle = (now / 2000) + (i * (2 * Math.PI / dronesRef.current.length));
                    drone.x = playerRef.current.x + Math.cos(angle) * DRONE_ORBIT_RADIUS;
                    drone.y = playerRef.current.y + Math.sin(angle) * DRONE_ORBIT_RADIUS;

                    if (now - drone.lastShotTime > DRONE_FIRE_RATE && enemiesRef.current.length > 0) {
                        let nearestEnemy: Enemy | null = null;
                        let minDistance = DRONE_RANGE;
                        for (const enemy of enemiesRef.current) {
                            const dist = Math.hypot(drone.x - enemy.x, drone.y - enemy.y);
                            if (dist < minDistance) { minDistance = dist; nearestEnemy = enemy; }
                        }
                        if (nearestEnemy) {
                            const bulletAngle = Math.atan2(nearestEnemy.y - drone.y, nearestEnemy.x - drone.x);
                            bulletsRef.current.push({ x: drone.x, y: drone.y, radius: 3, vx: Math.cos(bulletAngle) * 7, vy: Math.sin(bulletAngle) * 7, damage: 1, isPlayerBullet: true, pierceLeft: 0, hitEnemies: new Set() });
                            drone.lastShotTime = now;
                        }
                    }
                });

                // Update Enemies
                enemiesRef.current.forEach(enemy => {
                    const dx = playerRef.current.x - enemy.x;
                    const dy = playerRef.current.y - enemy.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (enemy.type === EnemyType.Shooter && dist < 300) {
                        if (now - (enemy.lastShotTime ?? 0) > (enemy.shootCooldown ?? 2000)) {
                             const angle = Math.atan2(dy, dx);
                             bulletsRef.current.push({ x: enemy.x, y: enemy.y, radius: 5, vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4, damage: 1, isPlayerBullet: false, pierceLeft: 0, hitEnemies: new Set() });
                             enemy.lastShotTime = now;
                        }
                    } else {
                         if (dist > 1) {
                            enemy.x += (dx / dist) * enemy.speed;
                            enemy.y += (dy / dist) * enemy.speed;
                        }
                    }
                });
                
                // --- COLLISION LOGIC ---
                // Player Bullets vs Enemies
                for (let i = bulletsRef.current.length - 1; i >= 0; i--) {
                    const bullet = bulletsRef.current[i];
                    if (!bullet.isPlayerBullet) continue;
                    for (let j = enemiesRef.current.length - 1; j >= 0; j--) {
                        const enemy = enemiesRef.current[j];
                        if (bullet.hitEnemies.has(enemy)) continue;

                        const dist = Math.hypot(bullet.x - enemy.x, bullet.y - enemy.y);
                        if (dist < bullet.radius + enemy.radius) {
                            enemy.health -= bullet.damage;
                            bullet.hitEnemies.add(enemy);

                            if (bullet.pierceLeft <= 0) {
                                bulletsRef.current.splice(i, 1);
                            } else {
                                bullet.pierceLeft--;
                            }
                            
                            if (enemy.health <= 0) {
                                newScore += 10;
                                if (upgradesRef.current.vampirism > 0) {
                                    playerHealthRef.current = Math.min(upgradesRef.current.maxHealth, playerHealthRef.current + upgradesRef.current.vampirism);
                                }
                                enemiesRef.current.splice(j, 1);
                            }
                            if (bullet.pierceLeft <=0) break; 
                        }
                    }
                }
                
                // Katana vs Enemies
                const slash = katanaSlashRef.current;
                if (slash && now < slash.endTime) {
                    for(const enemy of enemiesRef.current) {
                        if (slash.hitEnemies.has(enemy)) continue;
                        const dist = Math.hypot(slash.x - enemy.x, slash.y - enemy.y);
                        if (dist < slash.range + enemy.radius) {
                            const angleToEnemy = Math.atan2(enemy.y - slash.y, enemy.x - slash.x);
                            let angleDiff = Math.abs(angleToEnemy - slash.angle);
                            if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
                            if (angleDiff < slash.arc / 2) {
                                enemy.health -= slash.damage;
                                slash.hitEnemies.add(enemy);
                                 if (enemy.health <= 0) {
                                    newScore += 10;
                                    if (upgradesRef.current.vampirism > 0) {
                                        playerHealthRef.current = Math.min(upgradesRef.current.maxHealth, playerHealthRef.current + upgradesRef.current.vampirism);
                                    }
                                    enemiesRef.current = enemiesRef.current.filter(e => e !== enemy);
                                }
                            }
                        }
                    }
                } else if (slash) {
                    katanaSlashRef.current = null;
                }

                // Enemy Bullets vs Player
                for (let i = bulletsRef.current.length - 1; i >= 0; i--) {
                     const bullet = bulletsRef.current[i];
                     if (bullet.isPlayerBullet) continue;
                     const dist = Math.hypot(bullet.x - playerRef.current.x, bullet.y - playerRef.current.y);
                     if (dist < bullet.radius + playerRef.current.radius) {
                         playerHealthRef.current = Math.max(0, playerHealthRef.current - bullet.damage);
                         bulletsRef.current.splice(i, 1);
                     }
                }
                
                // Player vs Enemies
                for (let i = enemiesRef.current.length - 1; i >= 0; i--) {
                    const enemy = enemiesRef.current[i];
                    const dist = Math.hypot(enemy.x - playerRef.current.x, enemy.y - playerRef.current.y);
                     if (dist < enemy.radius + playerRef.current.radius) {
                         playerHealthRef.current = Math.max(0, playerHealthRef.current - 1);
                         enemiesRef.current.splice(i, 1);
                     }
                }

                // Filter off-screen bullets
                bulletsRef.current = bulletsRef.current.filter(b => b.x > -10 && b.x < canvas.clientWidth + 10 && b.y > -10 && b.y < canvas.clientHeight + 10);
                
                // Check win/loss/state & update React state
                if (playerHealthRef.current <= 0 || hungerTimeLeft <= 0) {
                    setGameState(p => ({...p, isGameOver: true, playerHealth: 0 }));
                } else if (enemiesRef.current.length === 0) {
                    setGameState(p => {
                        const nextWave = p.wave + 1;
                        spawnEnemies(nextWave);
                        return {...p, score: newScore, wave: nextWave, hungerTimeLeft, speedBoostTimeLeft, playerHealth: Math.round(playerHealthRef.current)};
                    });
                } else {
                    setGameState(p => ({...p, score: newScore, hungerTimeLeft, speedBoostTimeLeft, playerHealth: Math.round(playerHealthRef.current)}));
                }
            }

            // --- DRAWING LOGIC ---
            ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
            
            // Draw Player
            ctx.save();
            ctx.translate(playerRef.current.x, playerRef.current.y);
            const angle = Math.atan2(mousePosRef.current.y - playerRef.current.y, mousePosRef.current.x - playerRef.current.x);
            ctx.rotate(angle);
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(playerRef.current.radius, 0);
            ctx.lineTo(-playerRef.current.radius, -playerRef.current.radius / 1.5);
            ctx.lineTo(-playerRef.current.radius, playerRef.current.radius / 1.5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();

            // Draw Drones
            dronesRef.current.forEach(drone => {
                ctx.beginPath();
                ctx.arc(drone.x, drone.y, 8, 0, Math.PI * 2);
                ctx.fillStyle = '#a78bfa';
                ctx.fill();
                ctx.strokeStyle = '#ede9fe';
                ctx.lineWidth = 2;
                ctx.stroke();
            });

            // Draw Bullets
            bulletsRef.current.forEach(b => {
                ctx.fillStyle = b.isPlayerBullet ? '#facc15' : '#fca5a5';
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
                ctx.fill();
            });

            // Draw Enemies
            enemiesRef.current.forEach(e => {
                const color = { [EnemyType.Grunt]:'#ef4444', [EnemyType.Tank]:'#991b1b', [EnemyType.Rusher]:'#fb923c', [EnemyType.Shooter]:'#a78bfa'}[e.type];
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
                ctx.fill();
                // Health bar
                if (e.health < e.maxHealth) {
                    ctx.fillStyle = 'red';
                    ctx.fillRect(e.x - e.radius, e.y - e.radius - 8, e.radius*2, 4);
                    ctx.fillStyle = 'green';
                    ctx.fillRect(e.x - e.radius, e.y - e.radius - 8, e.radius*2 * (e.health/e.maxHealth), 4);
                }
            });
            
            // Draw Katana Slash
            const slash = katanaSlashRef.current;
            if (slash && Date.now() < slash.endTime) {
                ctx.save();
                ctx.translate(slash.x, slash.y);
                ctx.rotate(slash.angle);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, slash.range, -slash.arc / 2, slash.arc / 2);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }

            animationFrameId.current = requestAnimationFrame(gameLoop);
        };

        // --- EVENT LISTENERS ---
        const handleKeyDown = (e: KeyboardEvent) => { 
            const key = e.key.toLowerCase();
            keysPressedRef.current[key] = true; 
            
            if (key === '1') setCurrentWeapon(WeaponType.Pistol);
            else if (key === '2') setCurrentWeapon(WeaponType.Shotgun);
            else if (key === '3') setCurrentWeapon(WeaponType.MachineGun);
            else if (key === '4') setCurrentWeapon(WeaponType.Katana);
        };
        const handleKeyUp = (e: KeyboardEvent) => { keysPressedRef.current[e.key.toLowerCase()] = false; };
        const handleMouseMove = (e: MouseEvent) => {
            const rect = canvas.getBoundingClientRect();
            mousePosRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        };
        const handleMouseDown = (e: MouseEvent) => { 
            keysPressedRef.current['mouse0'] = true; 
            if (isPausedRef.current || gameState.isGameOver) return;
            
            const now = Date.now();
            const weaponStats = upgradesRef.current.weapons[currentWeaponRef.current];

            if (now - lastShotTimeRef.current < weaponStats.fireRate) return;
            
            const angle = Math.atan2(mousePosRef.current.y - playerRef.current.y, mousePosRef.current.x - playerRef.current.x);
            switch(currentWeaponRef.current) {
                case WeaponType.Pistol:
                case WeaponType.MachineGun: // handled by auto-fire logic
                    bulletsRef.current.push({ x: playerRef.current.x, y: playerRef.current.y, radius: 4, vx: Math.cos(angle) * (weaponStats.bulletSpeed ?? 10), vy: Math.sin(angle) * (weaponStats.bulletSpeed ?? 10), damage: weaponStats.damage, isPlayerBullet: true, pierceLeft: weaponStats.pierce ?? 0, hitEnemies: new Set() });
                    break;
                case WeaponType.Shotgun:
                    for(let i=0; i < (weaponStats.pellets ?? 5); i++) {
                        const spreadAngle = angle + (Math.random() - 0.5) * (weaponStats.spread ?? 0.5);
                        bulletsRef.current.push({ x: playerRef.current.x, y: playerRef.current.y, radius: 3, vx: Math.cos(spreadAngle) * (weaponStats.bulletSpeed ?? 8), vy: Math.sin(spreadAngle) * (weaponStats.bulletSpeed ?? 8), damage: weaponStats.damage, isPlayerBullet: true, pierceLeft: 0, hitEnemies: new Set() });
                    }
                    break;
                case WeaponType.Katana:
                    katanaSlashRef.current = { x: playerRef.current.x, y: playerRef.current.y, angle, range: weaponStats.range ?? 70, arc: weaponStats.arc ?? Math.PI/2, endTime: now + 100, hitEnemies: new Set(), damage: weaponStats.damage };
                    break;
            }
             lastShotTimeRef.current = now;
        };
        const handleMouseUp = () => { keysPressedRef.current['mouse0'] = false; };
        
        // Setup
        initCanvas();
        restartGame();
        const resizeObserver = new ResizeObserver(() => requestAnimationFrame(initCanvas));
        resizeObserver.observe(canvas);
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        canvas.addEventListener('mousemove', handleMouseMove);
        canvas.addEventListener('mousedown', handleMouseDown);
        canvas.addEventListener('mouseup', handleMouseUp);
        
        animationFrameId.current = requestAnimationFrame(gameLoop);

        // Cleanup
        return () => {
            if(animationFrameId.current) cancelAnimationFrame(animationFrameId.current);
            resizeObserver.disconnect();
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            const currentCanvas = canvasRef.current;
            if (currentCanvas) {
                currentCanvas.removeEventListener('mousemove', handleMouseMove);
                currentCanvas.removeEventListener('mousedown', handleMouseDown);
                currentCanvas.removeEventListener('mouseup', handleMouseUp);
            }
        };
    }, [canvasRef, spawnEnemies, restartGame]); // Minimal dependencies to avoid re-running setup

    return { gameState, restartGame, eatFood, currentWeapon };
};

export default useTopDownShooter;
