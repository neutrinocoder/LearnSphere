import React, { useRef, useEffect } from 'react';

// Assume p5 is available on the window object
declare const window: any;

interface P5GameProps {
    isPaused: boolean;
    coins: number;
    setCoins: React.Dispatch<React.SetStateAction<number>>;
}

const P5Game: React.FC<P5GameProps> = ({ isPaused, setCoins }) => {
    const sketchRef = useRef<HTMLDivElement>(null);
    const p5Instance = useRef<any>(null);

    useEffect(() => {
        const p5 = window.p5;

        const sketch = (p: any) => {
            
            // ==================================
            // === GLOBAL VARIABLE DECLARATIONS ===
            // ==================================

            // --- Game State ---
            let isExternallyPaused = false;
            let isGameOver = false;
            let score = 0;
            let level = 0;

            // --- Player ---
            let player: any;
            let playerSize = 20;
            let playerSpeed = 4;
            let playerHealth = 100;
            let maxPlayerHealth = 100;

            // --- Combat ---
            let bullets: any[] = [];
            let enemies: any[] = [];
            let lastShotTime = 0;
            let fireRate = 250; // ms between shots

            let setCoinsCallback: any = () => {};

            p.updateWithProps = (props: any) => {
                if(props.isPaused !== undefined) {
                    isExternallyPaused = props.isPaused;
                }
                if(props.setCoins) {
                    setCoinsCallback = props.setCoins;
                }
            };

            p.setup = () => {
                p.createCanvas(sketchRef.current!.clientWidth, sketchRef.current!.clientHeight);
                player = p.createVector(p.width / 2, p.height / 2);
                p.noStroke();
                startLevel();
            };

            p.draw = () => {
                p.background('#0f172a'); // Dark blue background

                if (isGameOver) {
                    drawGameOver();
                    return;
                }

                if (isExternallyPaused) {
                    drawPauseScreen();
                    // Still draw game objects underneath pause screen
                    drawPlayer();
                    enemies.forEach(e => e.draw());
                    bullets.forEach(b => b.draw());
                    drawUI();
                    return;
                }

                // --- UPDATE & DRAW GAME OBJECTS ---
                handlePlayerMovement();
                handleShooting();
                
                handleEnemies();
                handleBullets();
                handleCollisions();

                drawPlayer();
                drawUI();
                
                // --- Level Progression ---
                if (enemies.length === 0) {
                    startLevel();
                }
            };
            
            p.windowResized = () => {
                p.resizeCanvas(sketchRef.current!.clientWidth, sketchRef.current!.clientHeight);
            };
            
            p.keyPressed = () => {
                if (isGameOver && (p.key === 'r' || p.key === 'R')) {
                    resetGame();
                }
            };

            // ==================================
            // === HELPER FUNCTIONS ===
            // ==================================

            const resetGame = () => {
                playerHealth = maxPlayerHealth;
                score = 0;
                level = 0;
                enemies = [];
                bullets = [];
                isGameOver = false;
                startLevel();
            };

            const startLevel = () => {
                level++;
                const enemyCount = 2 + level * 2;
                for (let i = 0; i < enemyCount; i++) {
                    let edge = p.floor(p.random(4));
                    let x, y;
                    if (edge === 0) { // Top
                        x = p.random(p.width);
                        y = -20;
                    } else if (edge === 1) { // Right
                        x = p.width + 20;
                        y = p.random(p.height);
                    } else if (edge === 2) { // Bottom
                        x = p.random(p.width);
                        y = p.height + 20;
                    } else { // Left
                        x = -20;
                        y = p.random(p.height);
                    }
                    
                    let type = 'Grunt';
                    if (level > 6 && p.random() < 0.15) {
                        type = 'Shooter';
                    } else if (level > 4 && p.random() < 0.2) {
                        type = 'Tank';
                    } else if (level > 2 && p.random() < 0.25) {
                        type = 'Rusher';
                    }
                    enemies.push(new Enemy(x, y, type));
                }
            };

            const handlePlayerMovement = () => {
                if (p.keyIsDown(p.LEFT_ARROW) || p.keyIsDown(65)) player.x -= playerSpeed;
                if (p.keyIsDown(p.RIGHT_ARROW) || p.keyIsDown(68)) player.x += playerSpeed;
                if (p.keyIsDown(p.UP_ARROW) || p.keyIsDown(87)) player.y -= playerSpeed;
                if (p.keyIsDown(p.DOWN_ARROW) || p.keyIsDown(83)) player.y += playerSpeed;

                player.x = p.constrain(player.x, playerSize / 2, p.width - playerSize / 2);
                player.y = p.constrain(player.y, playerSize / 2, p.height - playerSize / 2);
            };

            const handleShooting = () => {
                if (p.mouseIsPressed && p.millis() - lastShotTime > fireRate) {
                    let angle = p.atan2(p.mouseY - player.y, p.mouseX - player.x);
                    bullets.push(new Bullet(player.x, player.y, angle, true));
                    lastShotTime = p.millis();
                }
            };

            const handleEnemies = () => {
                for (let i = enemies.length - 1; i >= 0; i--) {
                    enemies[i].update();
                    enemies[i].draw();
                }
            };
            
            const handleBullets = () => {
                for (let i = bullets.length - 1; i >= 0; i--) {
                    bullets[i].update();
                    bullets[i].draw();
                    if (bullets[i].isOffscreen()) {
                        bullets.splice(i, 1);
                    }
                }
            };

            const handleCollisions = () => {
                // Player bullets hitting enemies
                for (let i = bullets.length - 1; i >= 0; i--) {
                    if (!bullets[i] || !bullets[i].isPlayerBullet) continue;

                    for (let j = enemies.length - 1; j >= 0; j--) {
                        if (bullets[i] && enemies[j] && bullets[i].hits(enemies[j])) {
                            enemies[j].health -= bullets[i].damage;
                            bullets.splice(i, 1);
                            
                            if (enemies[j].health <= 0) {
                                score += enemies[j].points;
                                setCoinsCallback((prev: number) => prev + Math.floor(enemies[j].points / 10));
                                enemies.splice(j, 1);
                            }
                            break; 
                        }
                    }
                }

                // Enemies hitting player
                for (let i = enemies.length - 1; i >= 0; i--) {
                    if (enemies[i].hitsPlayer()) {
                        playerHealth -= 20;
                        enemies.splice(i, 1);
                        if (playerHealth <= 0) {
                            playerHealth = 0;
                            isGameOver = true;
                        }
                    }
                }
                
                 // Enemy bullets hitting player
                for (let i = bullets.length - 1; i >= 0; i--) {
                    if (bullets[i] && !bullets[i].isPlayerBullet) {
                        let d = p.dist(bullets[i].pos.x, bullets[i].pos.y, player.x, player.y);
                        if (d < bullets[i].size + playerSize) {
                            playerHealth -= 10; // Bullet damage
                            bullets.splice(i, 1);
                            if (playerHealth <= 0) {
                                playerHealth = 0;
                                isGameOver = true;
                            }
                        }
                    }
                }
            };
            
            // --- DRAWING FUNCTIONS ---

            const drawPlayer = () => {
                p.push();
                p.translate(player.x, player.y);
                let angle = p.atan2(p.mouseY - player.y, p.mouseX - player.x);
                p.rotate(angle);
                p.fill(38, 189, 248); // Bright blue
                p.triangle(-playerSize, -playerSize, -playerSize, playerSize, playerSize, 0);
                p.pop();
            };
            
            const drawUI = () => {
                // Health Bar
                p.fill(100);
                p.rect(10, 10, 200, 20);
                p.fill(0, 255, 0);
                let healthWidth = p.map(playerHealth, 0, maxPlayerHealth, 0, 200);
                p.rect(10, 10, healthWidth, 20);

                // Score and Level
                p.fill(255);
                p.textSize(18);
                p.textAlign(p.RIGHT);
                p.text(`Score: ${score}`, p.width - 10, 25);
                p.text(`Wave: ${level}`, p.width - 10, 50);
            };

            const drawGameOver = () => {
                p.fill(0, 150);
                p.rect(0, 0, p.width, p.height);
                p.fill(255, 0, 0);
                p.textAlign(p.CENTER, p.CENTER);
                p.textSize(64);
                p.text("GAME OVER", p.width / 2, p.height / 2 - 40);
                p.textSize(32);
                p.fill(255);
                p.text(`Final Score: ${score}`, p.width / 2, p.height / 2 + 20);
                p.textSize(24);
                p.text("Press 'R' to Restart", p.width / 2, p.height / 2 + 60);
            };

            const drawPauseScreen = () => {
                p.fill(0, 150);
                p.rect(0, 0, p.width, p.height);
                p.fill(255, 255, 0);
                p.textAlign(p.CENTER, p.CENTER);
                p.textSize(64);
                p.text("PAUSED", p.width / 2, p.height / 2);
            };

            // ==================================
            // === CLASSES ===
            // ==================================

            class Bullet {
                pos: any;
                vel: any;
                size = 5;
                speed = 8;
                isPlayerBullet: boolean;
                damage = 1;
                
                constructor(x: number, y: number, angle: number, isPlayerBullet = true) {
                    this.pos = p.createVector(x, y);
                    this.vel = p5.Vector.fromAngle(angle).mult(this.speed);
                    this.isPlayerBullet = isPlayerBullet;
                }

                update() {
                    this.pos.add(this.vel);
                }

                draw() {
                    p.fill(this.isPlayerBullet ? '#facc15' : '#fca5a5'); // Gold for player, Pink for enemy
                    p.ellipse(this.pos.x, this.pos.y, this.size * 2, this.size * 2);
                }

                isOffscreen() {
                    return (this.pos.x < 0 || this.pos.x > p.width || this.pos.y < 0 || this.pos.y > p.height);
                }

                hits(enemy: Enemy) {
                    let d = p.dist(this.pos.x, this.pos.y, enemy.pos.x, enemy.pos.y);
                    return d < this.size + enemy.size;
                }
            }

            class Enemy {
                pos: any;
                vel: any;
                size: number;
                speed: number;
                health: number;
                maxHealth: number;
                type: string;
                color: any;
                points: number;
                shootCooldown?: number;
                lastShotTime?: number;

                constructor(x: number, y: number, type: string) {
                    this.pos = p.createVector(x, y);
                    this.type = type;

                    switch (type) {
                        case 'Rusher':
                            this.size = 12;
                            this.speed = 2.5;
                            this.health = 2;
                            this.color = p.color(251, 146, 60); // orange
                            this.points = 15;
                            break;
                        case 'Tank':
                            this.size = 25;
                            this.speed = 0.8;
                            this.health = 10;
                            this.color = p.color(153, 27, 27); // dark red
                            this.points = 30;
                            break;
                        case 'Shooter':
                            this.size = 15;
                            this.speed = 1;
                            this.health = 3;
                            this.color = p.color(167, 139, 250); // purple
                            this.shootCooldown = 2000;
                            this.lastShotTime = p.millis();
                            this.points = 25;
                            break;
                        default: // Grunt
                            this.size = 18;
                            this.speed = 1.0;
                            this.health = 1;
                            this.color = p.color(239, 68, 68); // red
                            this.points = 10;
                    }
                    this.maxHealth = this.health;
                }

                update() {
                    if (this.type === 'Shooter') {
                        let distToPlayer = p.dist(this.pos.x, this.pos.y, player.x, player.y);
                        
                        if (distToPlayer < 350) { // Stay at a distance and shoot
                             if (this.lastShotTime && p.millis() - this.lastShotTime > this.shootCooldown!) {
                                let angle = p.atan2(player.y - this.pos.y, player.x - this.pos.x);
                                bullets.push(new Bullet(this.pos.x, this.pos.y, angle, false));
                                this.lastShotTime = p.millis();
                            }
                        } else { // Move towards player if too far
                            let angle = p.atan2(player.y - this.pos.y, player.x - this.pos.x);
                            this.vel = p5.Vector.fromAngle(angle).mult(this.speed);
                            this.pos.add(this.vel);
                        }
                    } else { // For other enemy types
                        let angle = p.atan2(player.y - this.pos.y, player.x - this.pos.x);
                        this.vel = p5.Vector.fromAngle(angle).mult(this.speed);
                        this.pos.add(this.vel);
                    }
                }

                draw() {
                    p.fill(this.color);
                    p.ellipse(this.pos.x, this.pos.y, this.size * 2, this.size * 2);

                     // Health bar
                    if (this.health < this.maxHealth) {
                        const healthBarWidth = this.size * 1.5;
                        const healthBarHeight = 5;
                        const yOffset = this.pos.y - this.size - 10;
                        p.fill(150, 0, 0); // Red background
                        p.rect(this.pos.x - healthBarWidth / 2, yOffset, healthBarWidth, healthBarHeight);
                        p.fill(0, 200, 0); // Green foreground
                        const currentHealthWidth = healthBarWidth * (this.health / this.maxHealth);
                        p.rect(this.pos.x - healthBarWidth / 2, yOffset, currentHealthWidth, healthBarHeight);
                    }
                }

                hitsPlayer() {
                    let d = p.dist(this.pos.x, this.pos.y, player.x, player.y);
                    return d < this.size + playerSize / 2;
                }
            }
        };

        if (sketchRef.current) {
            if (p5Instance.current) {
                p5Instance.current.remove();
            }
            p5Instance.current = new p5(sketch, sketchRef.current);
        }

        return () => {
            p5Instance.current?.remove();
        };
    }, []);

    useEffect(() => {
        if (p5Instance.current?.updateWithProps) {
            p5Instance.current.updateWithProps({ isPaused, setCoins });
        }
    }, [isPaused, setCoins]);

    return <div ref={sketchRef} className="w-full h-full"></div>;
};

export default P5Game;
