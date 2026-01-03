// ============================================
// COSMIC DEFENDER - Space Shooter Game
// ============================================

// Game Configuration
const CONFIG = {
    canvas: null,
    ctx: null,
    width: 0,
    height: 0,
    
    // Game State
    state: 'menu', // menu, playing, paused, gameover
    
    // Difficulty Settings
    difficulties: {
        easy: { enemySpeed: 1.5, enemySpawnRate: 0.008, enemyHealth: 1 },
        medium: { enemySpeed: 2, enemySpawnRate: 0.012, enemyHealth: 1 },
        hard: { enemySpeed: 2.5, enemySpawnRate: 0.018, enemyHealth: 2 }
    },
    difficulty: 'medium',
    
    // Game Stats
    score: 0,
    lives: 3,
    level: 1,
    highScore: 0,
    
    // Game Objects
    player: null,
    bullets: [],
    enemies: [],
    particles: [],
    stars: [],
    
    // Controls
    keys: {},
    touch: { x: 0, y: 0, isActive: false },
    
    // Timing
    lastTime: 0,
    enemySpawnTimer: 0,
    levelUpScore: 1000
};

// ============================================
// Player Class
// ============================================
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.speed = 5;
        this.color = '#00ffff';
        this.lastShot = 0;
        this.shootCooldown = 300; // milliseconds
    }
    
    update() {
        // Handle keyboard movement
        if (CONFIG.keys['ArrowLeft'] || CONFIG.keys['a'] || CONFIG.keys['A']) {
            this.x -= this.speed;
        }
        if (CONFIG.keys['ArrowRight'] || CONFIG.keys['d'] || CONFIG.keys['D']) {
            this.x += this.speed;
        }
        if (CONFIG.keys['ArrowUp'] || CONFIG.keys['w'] || CONFIG.keys['W']) {
            this.y -= this.speed;
        }
        if (CONFIG.keys['ArrowDown'] || CONFIG.keys['s'] || CONFIG.keys['S']) {
            this.y += this.speed;
        }
        
        // Handle touch movement
        if (CONFIG.touch.isActive) {
            const dx = CONFIG.touch.x - this.x;
            const dy = CONFIG.touch.y - this.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance > 5) {
                this.x += (dx / distance) * this.speed;
                this.y += (dy / distance) * this.speed;
            }
        }
        
        // Keep player within bounds
        this.x = Math.max(this.width / 2, Math.min(CONFIG.width - this.width / 2, this.x));
        this.y = Math.max(this.height / 2, Math.min(CONFIG.height - this.height / 2, this.y));
    }
    
    shoot() {
        const now = Date.now();
        if (now - this.lastShot > this.shootCooldown) {
            CONFIG.bullets.push(new Bullet(this.x, this.y - this.height / 2));
            this.lastShot = now;
            return true;
        }
        return false;
    }
    
    draw() {
        const { ctx } = CONFIG;
        
        // Draw spaceship (triangle)
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw engine glow
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.moveTo(-this.width / 4, this.height / 2);
        ctx.lineTo(0, this.height / 2 + 10);
        ctx.lineTo(this.width / 4, this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }
    
    getBounds() {
        return {
            x: this.x - this.width / 2,
            y: this.y - this.height / 2,
            width: this.width,
            height: this.height
        };
    }
}

// ============================================
// Bullet Class
// ============================================
class Bullet {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 4;
        this.height = 12;
        this.speed = 8;
        this.color = '#ffff00';
    }
    
    update() {
        this.y -= this.speed;
    }
    
    draw() {
        const { ctx } = CONFIG;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x - this.width / 2, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }
    
    isOffScreen() {
        return this.y < -this.height;
    }
    
    getBounds() {
        return {
            x: this.x - this.width / 2,
            y: this.y,
            width: this.width,
            height: this.height
        };
    }
}

// ============================================
// Enemy Class
// ============================================
class Enemy {
    constructor(x) {
        this.x = x;
        this.y = -30;
        this.size = 30 + Math.random() * 20;
        this.speed = CONFIG.difficulties[CONFIG.difficulty].enemySpeed + Math.random();
        this.color = `hsl(${Math.random() * 60}, 70%, 50%)`;
        this.rotation = 0;
        this.rotationSpeed = (Math.random() - 0.5) * 0.1;
        this.health = CONFIG.difficulties[CONFIG.difficulty].enemyHealth;
        this.maxHealth = this.health;
    }
    
    update() {
        this.y += this.speed;
        this.rotation += this.rotationSpeed;
    }
    
    draw() {
        const { ctx } = CONFIG;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        
        // Draw asteroid
        ctx.fillStyle = this.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const angle = (Math.PI * 2 * i) / 8;
            const radius = this.size / 2 + Math.sin(i * 2) * 5;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw health bar if damaged
        if (this.health < this.maxHealth) {
            const barWidth = this.size;
            const barHeight = 4;
            const healthPercent = this.health / this.maxHealth;
            
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(-barWidth / 2, -this.size / 2 - 10, barWidth, barHeight);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(-barWidth / 2, -this.size / 2 - 10, barWidth * healthPercent, barHeight);
        }
        
        ctx.restore();
    }
    
    isOffScreen() {
        return this.y > CONFIG.height + this.size;
    }
    
    takeDamage() {
        this.health--;
        if (this.health <= 0) {
            this.explode();
            return true;
        }
        return false;
    }
    
    explode() {
        // Create explosion particles
        for (let i = 0; i < 8; i++) {
            CONFIG.particles.push(new Particle(
                this.x,
                this.y,
                this.color,
                Math.random() * Math.PI * 2,
                Math.random() * 3 + 2
            ));
        }
    }
    
    getBounds() {
        return {
            x: this.x - this.size / 2,
            y: this.y - this.size / 2,
            width: this.size,
            height: this.size
        };
    }
}

// ============================================
// Particle Class
// ============================================
class Particle {
    constructor(x, y, color, angle, speed) {
        this.x = x;
        this.y = y;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
        this.color = color;
        this.life = 1.0;
        this.decay = 0.02;
        this.size = 3 + Math.random() * 3;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
        this.vx *= 0.98;
        this.vy *= 0.98;
    }
    
    draw() {
        const { ctx } = CONFIG;
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        ctx.restore();
    }
    
    isDead() {
        return this.life <= 0;
    }
}

// ============================================
// Star Field Background
// ============================================
function initStars() {
    CONFIG.stars = [];
    for (let i = 0; i < 100; i++) {
        CONFIG.stars.push({
            x: Math.random() * CONFIG.width,
            y: Math.random() * CONFIG.height,
            size: Math.random() * 2,
            speed: Math.random() * 0.5 + 0.2
        });
    }
}

function updateStars() {
    CONFIG.stars.forEach(star => {
        star.y += star.speed;
        if (star.y > CONFIG.height) {
            star.y = 0;
            star.x = Math.random() * CONFIG.width;
        }
    });
}

function drawStars() {
    const { ctx } = CONFIG;
    ctx.fillStyle = '#ffffff';
    CONFIG.stars.forEach(star => {
        ctx.globalAlpha = 0.8;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });
    ctx.globalAlpha = 1.0;
}

// ============================================
// Collision Detection
// ============================================
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// ============================================
// Game Initialization
// ============================================
function initGame() {
    CONFIG.canvas = document.getElementById('gameCanvas');
    CONFIG.ctx = CONFIG.canvas.getContext('2d');
    
    // Set canvas size
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    
    // Load high score
    CONFIG.highScore = parseInt(localStorage.getItem('cosmicDefenderHighScore') || '0');
    document.getElementById('high-score').textContent = CONFIG.highScore;
    
    // Initialize stars
    initStars();
    
    // Event Listeners
    setupEventListeners();
    
    // Start game loop
    gameLoop();
}

function resizeCanvas() {
    const container = CONFIG.canvas.parentElement;
    const maxWidth = container.clientWidth;
    const aspectRatio = 16 / 9;
    
    CONFIG.width = Math.min(maxWidth, 800);
    CONFIG.height = CONFIG.width / aspectRatio;
    
    CONFIG.canvas.width = CONFIG.width;
    CONFIG.canvas.height = CONFIG.height;
    
    // Reinitialize stars if game is running
    if (CONFIG.state === 'playing') {
        initStars();
    }
}

function setupEventListeners() {
    // Button events
    document.getElementById('startBtn').addEventListener('click', startGame);
    document.getElementById('restartBtn').addEventListener('click', startGame);
    document.getElementById('menuBtn').addEventListener('click', showMenu);
    document.getElementById('pauseMenuBtn').addEventListener('click', showMenu);
    document.getElementById('resumeBtn').addEventListener('click', resumeGame);
    
    // Mobile shoot button
    document.getElementById('shootBtn').addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (CONFIG.state === 'playing') {
            CONFIG.player.shoot();
        }
    });
    document.getElementById('shootBtn').addEventListener('click', () => {
        if (CONFIG.state === 'playing') {
            CONFIG.player.shoot();
        }
    });
    
    // Keyboard events
    window.addEventListener('keydown', (e) => {
        CONFIG.keys[e.key] = true;
        
        if (e.key === ' ' || e.key === 'Space') {
            e.preventDefault();
            if (CONFIG.state === 'playing') {
                CONFIG.player.shoot();
            }
        }
        
        if (e.key === 'p' || e.key === 'P') {
            if (CONFIG.state === 'playing') {
                pauseGame();
            } else if (CONFIG.state === 'paused') {
                resumeGame();
            }
        }
    });
    
    window.addEventListener('keyup', (e) => {
        CONFIG.keys[e.key] = false;
    });
    
    // Touch events for mobile
    CONFIG.canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    CONFIG.canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    CONFIG.canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    
    // Mouse events for desktop (optional touch simulation)
    CONFIG.canvas.addEventListener('mousemove', (e) => {
        if (CONFIG.state === 'playing') {
            const rect = CONFIG.canvas.getBoundingClientRect();
            CONFIG.touch.x = e.clientX - rect.left;
            CONFIG.touch.y = e.clientY - rect.top;
            CONFIG.touch.isActive = true;
        }
    });
    
    CONFIG.canvas.addEventListener('mouseleave', () => {
        CONFIG.touch.isActive = false;
    });
    
    CONFIG.canvas.addEventListener('click', (e) => {
        if (CONFIG.state === 'playing') {
            CONFIG.player.shoot();
        }
    });
}

function handleTouchStart(e) {
    e.preventDefault();
    if (CONFIG.state === 'playing') {
        const rect = CONFIG.canvas.getBoundingClientRect();
        const touch = e.touches[0];
        CONFIG.touch.x = touch.clientX - rect.left;
        CONFIG.touch.y = touch.clientY - rect.top;
        CONFIG.touch.isActive = true;
    }
}

function handleTouchMove(e) {
    e.preventDefault();
    if (CONFIG.state === 'playing' && CONFIG.touch.isActive) {
        const rect = CONFIG.canvas.getBoundingClientRect();
        const touch = e.touches[0];
        CONFIG.touch.x = touch.clientX - rect.left;
        CONFIG.touch.y = touch.clientY - rect.top;
    }
}

function handleTouchEnd(e) {
    e.preventDefault();
    CONFIG.touch.isActive = false;
}

// ============================================
// Game State Management
// ============================================
function startGame() {
    // Get difficulty
    CONFIG.difficulty = document.getElementById('difficulty').value;
    
    // Reset game state
    CONFIG.state = 'playing';
    CONFIG.score = 0;
    CONFIG.lives = 3;
    CONFIG.level = 1;
    CONFIG.bullets = [];
    CONFIG.enemies = [];
    CONFIG.particles = [];
    CONFIG.enemySpawnTimer = 0;
    
    // Create player
    CONFIG.player = new Player(CONFIG.width / 2, CONFIG.height - 80);
    
    // Initialize stars
    initStars();
    
    // Update UI
    updateUI();
    document.getElementById('startScreen').classList.add('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('pauseScreen').classList.add('hidden');
}

function pauseGame() {
    CONFIG.state = 'paused';
    document.getElementById('pauseScreen').classList.remove('hidden');
}

function resumeGame() {
    CONFIG.state = 'playing';
    document.getElementById('pauseScreen').classList.add('hidden');
}

function showMenu() {
    CONFIG.state = 'menu';
    document.getElementById('startScreen').classList.remove('hidden');
    document.getElementById('gameOverScreen').classList.add('hidden');
    document.getElementById('pauseScreen').classList.add('hidden');
}

function gameOver() {
    CONFIG.state = 'gameover';
    
    // Check for new high score
    if (CONFIG.score > CONFIG.highScore) {
        CONFIG.highScore = CONFIG.score;
        localStorage.setItem('cosmicDefenderHighScore', CONFIG.highScore.toString());
        document.getElementById('newHighScore').classList.remove('hidden');
    } else {
        document.getElementById('newHighScore').classList.add('hidden');
    }
    
    // Update UI
    document.getElementById('finalScore').textContent = CONFIG.score;
    document.getElementById('finalLevel').textContent = CONFIG.level;
    document.getElementById('gameOverScreen').classList.remove('hidden');
}

// ============================================
// Game Update Logic
// ============================================
function update() {
    if (CONFIG.state !== 'playing') return;
    
    const difficulty = CONFIG.difficulties[CONFIG.difficulty];
    
    // Update player
    CONFIG.player.update();
    
    // Spawn enemies
    CONFIG.enemySpawnTimer++;
    if (Math.random() < difficulty.enemySpawnRate * (1 + CONFIG.level * 0.1)) {
        const x = Math.random() * (CONFIG.width - 60) + 30;
        CONFIG.enemies.push(new Enemy(x));
    }
    
    // Update bullets
    CONFIG.bullets.forEach(bullet => bullet.update());
    CONFIG.bullets = CONFIG.bullets.filter(bullet => !bullet.isOffScreen());
    
    // Update enemies
    CONFIG.enemies.forEach(enemy => enemy.update());
    CONFIG.enemies = CONFIG.enemies.filter(enemy => !enemy.isOffScreen());
    
    // Check bullet-enemy collisions
    const bulletsToRemove = [];
    const enemiesToRemove = new Set();
    
    for (let i = CONFIG.bullets.length - 1; i >= 0; i--) {
        const bullet = CONFIG.bullets[i];
        for (let j = CONFIG.enemies.length - 1; j >= 0; j--) {
            const enemy = CONFIG.enemies[j];
            if (checkCollision(bullet.getBounds(), enemy.getBounds())) {
                bulletsToRemove.push(i);
                
                // Damage enemy
                if (enemy.takeDamage()) {
                    // Enemy destroyed
                    CONFIG.score += 10 * CONFIG.level;
                    enemiesToRemove.add(j);
                    updateUI();
                }
                break; // Bullet can only hit one enemy
            }
        }
    }
    
    // Remove hit bullets
    bulletsToRemove.forEach(index => CONFIG.bullets.splice(index, 1));
    
    // Remove destroyed enemies
    CONFIG.enemies = CONFIG.enemies.filter((_, index) => !enemiesToRemove.has(index));
    
    // Check player-enemy collisions
    for (let i = CONFIG.enemies.length - 1; i >= 0; i--) {
        const enemy = CONFIG.enemies[i];
        if (checkCollision(CONFIG.player.getBounds(), enemy.getBounds())) {
            // Player hit
            CONFIG.enemies.splice(i, 1);
            CONFIG.lives--;
            updateUI();
            
            // Create explosion
            for (let j = 0; j < 15; j++) {
                CONFIG.particles.push(new Particle(
                    CONFIG.player.x,
                    CONFIG.player.y,
                    '#00ffff',
                    Math.random() * Math.PI * 2,
                    Math.random() * 4 + 2
                ));
            }
            
            if (CONFIG.lives <= 0) {
                gameOver();
                return;
            }
            break; // Only process one collision per frame
        }
    }
    
    // Update particles
    CONFIG.particles.forEach(particle => particle.update());
    CONFIG.particles = CONFIG.particles.filter(particle => !particle.isDead());
    
    // Update stars
    updateStars();
    
    // Level up
    const newLevel = Math.floor(CONFIG.score / CONFIG.levelUpScore) + 1;
    if (newLevel > CONFIG.level) {
        CONFIG.level = newLevel;
        updateUI();
    }
}

// ============================================
// Game Render Logic
// ============================================
function render() {
    const { ctx, width, height } = CONFIG;
    
    // Clear canvas
    ctx.fillStyle = '#000011';
    ctx.fillRect(0, 0, width, height);
    
    // Draw stars
    drawStars();
    
    if (CONFIG.state === 'playing' || CONFIG.state === 'paused') {
        // Draw player
        if (CONFIG.player) {
            CONFIG.player.draw();
        }
        
        // Draw bullets
        CONFIG.bullets.forEach(bullet => bullet.draw());
        
        // Draw enemies
        CONFIG.enemies.forEach(enemy => enemy.draw());
        
        // Draw particles
        CONFIG.particles.forEach(particle => particle.draw());
    }
}

// ============================================
// UI Updates
// ============================================
function updateUI() {
    document.getElementById('score').textContent = CONFIG.score;
    document.getElementById('lives').textContent = CONFIG.lives;
    document.getElementById('level').textContent = CONFIG.level;
    document.getElementById('high-score').textContent = CONFIG.highScore;
}

// ============================================
// Main Game Loop
// ============================================
function gameLoop(timestamp) {
    const deltaTime = timestamp - CONFIG.lastTime;
    CONFIG.lastTime = timestamp;
    
    update();
    render();
    
    requestAnimationFrame(gameLoop);
}

// ============================================
// Initialize on Load
// ============================================
window.addEventListener('load', initGame);

