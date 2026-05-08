class GatorJump {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('score');
        this.scoreFillElement = document.getElementById('scoreFill');
        this.gameOverElement = document.getElementById('gameOver');
        this.finalScoreElement = document.getElementById('finalScore');
        this.restartBtn = document.getElementById('restartBtn');
        
        this.setupCanvas();
        this.initGame();
        this.setupControls();
        this.startGame();
    }
    
    setupCanvas() {
        this.canvas.width = Math.min(window.innerWidth - 20, 400);
        this.canvas.height = Math.min(window.innerHeight - 100, 600);
    }
    
    initGame() {
        this.score = 0;
        this.maxScore = 0;
        this.isGameOver = false;
        this.camera = { y: 0 };
        this.gravity = 0.5;
        this.jumpPower = -12;
        
        // Player (blue alligator with improved graphics)
        this.player = {
            x: this.canvas.width / 2,
            y: this.canvas.height - 150,
            vx: 0,
            vy: 0,
            width: 40,
            height: 50,
            rotation: 0,
            eyeAnimation: 0
        };
        
        // Platforms
        this.platforms = [];
        this.platformColors = ['#8B4513', '#A0522D', '#CD853F', '#DEB887'];
        this.generateInitialPlatforms();
        
        // Particles for effects
        this.particles = [];
        
        // Touch/Mouse controls
        this.touchStartX = 0;
        this.tiltAngle = 0;
        this.mouseDown = false;
        this.mouseX = 0;
    }
    
    generateInitialPlatforms() {
        // Generate starting platforms
        for (let i = 0; i < 20; i++) {
            this.platforms.push({
                x: Math.random() * (this.canvas.width - 80) + 40,
                y: this.canvas.height - 50 - (i * 80),
                width: 80,
                height: 15,
                color: this.platformColors[Math.floor(Math.random() * this.platformColors.length)],
                type: Math.random() < 0.1 ? 'moving' : 'static',
                moveSpeed: (Math.random() - 0.5) * 2,
                moveRange: 100,
                startX: 0
            });
            
            if (this.platforms[i].type === 'moving') {
                this.platforms[i].startX = this.platforms[i].x;
            }
        }
    }
    
    setupControls() {
        // Device orientation for tilt controls
        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', (e) => {
                this.tiltAngle = e.gamma; // -90 to 90 degrees
                this.tiltAngle = Math.max(-30, Math.min(30, this.tiltAngle));
            });
        }
        
        // Touch controls as fallback
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            this.touchStartX = touch.clientX;
            this.mouseDown = true;
            this.mouseX = touch.clientX;
        });
        
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.mouseDown) {
                const touch = e.touches[0];
                this.mouseX = touch.clientX;
            }
        });
        
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.mouseDown = false;
        });
        
        // Mouse controls for desktop testing
        this.canvas.addEventListener('mousedown', (e) => {
            this.mouseDown = true;
            this.mouseX = e.clientX;
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.mouseDown) {
                this.mouseX = e.clientX;
            }
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.mouseDown = false;
        });
        
        // Restart button
        this.restartBtn.addEventListener('click', () => {
            this.restart();
        });
    }
    
    updatePlayer() {
        // Apply tilt or mouse control
        let controlInput = 0;
        
        if (Math.abs(this.tiltAngle) > 1) {
            controlInput = this.tiltAngle / 30;
        } else if (this.mouseDown) {
            const rect = this.canvas.getBoundingClientRect();
            const mouseX = this.mouseX - rect.left;
            controlInput = (mouseX - this.canvas.width / 2) / (this.canvas.width / 2);
        }
        
        this.player.vx = controlInput * 5;
        this.player.x += this.player.vx;
        
        // Apply gravity
        this.player.vy += this.gravity;
        this.player.y += this.player.vy;
        
        // Update rotation based on velocity
        this.player.rotation = this.player.vx * 0.05;
        
        // Update eye animation
        this.player.eyeAnimation += 0.1;
        
        // Wrap around screen edges
        if (this.player.x < -this.player.width) {
            this.player.x = this.canvas.width;
        } else if (this.player.x > this.canvas.width) {
            this.player.x = -this.player.width;
        }
        
        // Update camera to follow player
        if (this.player.y < this.camera.y + 200) {
            this.camera.y = this.player.y - 200;
        }
        
        // Check if player fell off screen
        if (this.player.y > this.camera.y + this.canvas.height + 100) {
            this.gameOver();
        }
    }
    
    updatePlatforms() {
        // Update moving platforms
        this.platforms.forEach(platform => {
            if (platform.type === 'moving') {
                platform.x += platform.moveSpeed;
                if (Math.abs(platform.x - platform.startX) > platform.moveRange) {
                    platform.moveSpeed *= -1;
                }
            }
        });
        
        // Generate new platforms as needed
        const highestPlatform = Math.min(...this.platforms.map(p => p.y));
        if (highestPlatform > this.camera.y - 100) {
            for (let i = 0; i < 5; i++) {
                const isMoving = Math.random() < 0.15;
                this.platforms.push({
                    x: Math.random() * (this.canvas.width - 80) + 40,
                    y: highestPlatform - 80 - (i * 80),
                    width: 80,
                    height: 15,
                    color: this.platformColors[Math.floor(Math.random() * this.platformColors.length)],
                    type: isMoving ? 'moving' : 'static',
                    moveSpeed: (Math.random() - 0.5) * 2,
                    moveRange: 100,
                    startX: 0
                });
                
                if (isMoving) {
                    this.platforms[this.platforms.length - 1].startX = this.platforms[this.platforms.length - 1].x;
                }
            }
        }
        
        // Remove platforms that are too far below
        this.platforms = this.platforms.filter(platform => 
            platform.y < this.camera.y + this.canvas.height + 100
        );
        
        // Check collisions with platforms
        this.platforms.forEach(platform => {
            if (this.player.vy > 0 && // Only when falling
                this.player.x + this.player.width > platform.x &&
                this.player.x < platform.x + platform.width &&
                this.player.y + this.player.height > platform.y &&
                this.player.y + this.player.height < platform.y + platform.height + 10) {
                
                // Jump!
                this.player.vy = this.jumpPower;
                this.player.y = platform.y - this.player.height;
                
                // Create landing particles
                this.createLandingParticles(platform.x + platform.width / 2, platform.y);
                
                // Update score based on height
                const heightScore = Math.floor(Math.abs(this.camera.y) / 10);
                if (heightScore > this.score) {
                    this.score = heightScore;
                    if (this.score > this.maxScore) {
                        this.maxScore = this.score;
                    }
                }
            }
        });
    }
    
    createLandingParticles(x, y) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * 4,
                vy: Math.random() * -2 - 1,
                life: 20,
                color: `hsl(${Math.random() * 60 + 20}, 70%, 60%)`
            });
        }
    }
    
    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.2;
            particle.life--;
            
            if (particle.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }
    
    drawBackground() {
        // Create gradient background
        const gradient = this.ctx.createLinearGradient(0, this.camera.y, 0, this.camera.y + this.canvas.height);
        gradient.addColorStop(0, '#87CEEB');
        gradient.addColorStop(0.5, '#98D8E8');
        gradient.addColorStop(1, '#B0E0E6');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw clouds
        this.drawClouds();
    }
    
    drawClouds() {
        const cloudY = this.camera.y + 100;
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        
        // Simple cloud shapes at different heights
        for (let i = 0; i < 5; i++) {
            const cloudX = (i * 150 + Math.abs(this.camera.y) * 0.1) % (this.canvas.width + 100) - 50;
            const cloudHeight = cloudY + (i * 200);
            
            if (cloudHeight > this.camera.y - 50 && cloudHeight < this.camera.y + this.canvas.height) {
                // Draw cloud circles
                this.ctx.beginPath();
                this.ctx.arc(cloudX, cloudHeight, 25, 0, Math.PI * 2);
                this.ctx.arc(cloudX + 25, cloudHeight, 30, 0, Math.PI * 2);
                this.ctx.arc(cloudX + 50, cloudHeight, 25, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }
    }
    
    drawPlayer() {
        this.ctx.save();
        this.ctx.translate(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2);
        this.ctx.rotate(this.player.rotation);
        
        // Draw alligator body with gradient
        const bodyGradient = this.ctx.createLinearGradient(-20, -25, 20, 25);
        bodyGradient.addColorStop(0, '#1E90FF');
        bodyGradient.addColorStop(1, '#4169E1');
        this.ctx.fillStyle = bodyGradient;
        this.ctx.fillRect(-20, -25, 40, 50);
        
        // Draw head
        this.ctx.fillStyle = '#1E90FF';
        this.ctx.fillRect(-25, -20, 50, 30);
        
        // Draw snout
        this.ctx.beginPath();
        this.ctx.moveTo(-25, -10);
        this.ctx.lineTo(-35, -5);
        this.ctx.lineTo(-35, 5);
        this.ctx.lineTo(-25, 10);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Draw eyes with animation
        const eyeBlink = Math.sin(this.player.eyeAnimation) > 0.95 ? 2 : 8;
        this.ctx.fillStyle = 'white';
        this.ctx.fillRect(-15, -15, 10, eyeBlink);
        this.ctx.fillRect(5, -15, 10, eyeBlink);
        
        if (eyeBlink > 2) {
            this.ctx.fillStyle = 'black';
            this.ctx.fillRect(-12, -12, 4, 4);
            this.ctx.fillRect(8, -12, 4, 4);
        }
        
        // Draw tail
        this.ctx.fillStyle = '#1E90FF';
        this.ctx.beginPath();
        this.ctx.moveTo(20, 0);
        this.ctx.lineTo(35, -5);
        this.ctx.lineTo(40, 0);
        this.ctx.lineTo(35, 5);
        this.ctx.closePath();
        this.ctx.fill();
        
        // Draw scales texture
        this.ctx.strokeStyle = 'rgba(0, 0, 139, 0.3)';
        this.ctx.lineWidth = 1;
        for (let i = -15; i <= 15; i += 5) {
            for (let j = -20; j <= 20; j += 5) {
                this.ctx.strokeRect(i, j, 4, 4);
            }
        }
        
        this.ctx.restore();
    }
    
    drawPlatforms() {
        this.platforms.forEach(platform => {
            // Only draw platforms visible on screen
            if (platform.y > this.camera.y - 50 && platform.y < this.camera.y + this.canvas.height + 50) {
                // Platform shadow
                this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
                this.ctx.fillRect(platform.x + 2, platform.y + 2, platform.width, platform.height);
                
                // Platform gradient
                const platformGradient = this.ctx.createLinearGradient(
                    platform.x, platform.y, 
                    platform.x, platform.y + platform.height
                );
                platformGradient.addColorStop(0, platform.color);
                platformGradient.addColorStop(1, this.shadeColor(platform.color, -20));
                
                this.ctx.fillStyle = platformGradient;
                this.ctx.fillRect(platform.x, platform.y, platform.width, platform.height);
                
                // Platform highlight
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                this.ctx.fillRect(platform.x, platform.y, platform.width, 3);
                
                // Moving platform indicator
                if (platform.type === 'moving') {
                    this.ctx.strokeStyle = '#FFD700';
                    this.ctx.lineWidth = 2;
                    this.ctx.strokeRect(platform.x - 1, platform.y - 1, platform.width + 2, platform.height + 2);
                }
            }
        });
    }
    
    drawParticles() {
        this.particles.forEach(particle => {
            this.ctx.fillStyle = particle.color;
            this.ctx.globalAlpha = particle.life / 20;
            this.ctx.fillRect(particle.x - 2, particle.y - 2, 4, 4);
        });
        this.ctx.globalAlpha = 1;
    }
    
    shadeColor(color, percent) {
        const num = parseInt(color.replace("#", ""), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255))
            .toString(16).slice(1);
    }
    
    draw() {
        // Clear and setup canvas
        this.ctx.save();
        this.ctx.translate(0, -this.camera.y);
        
        // Draw game elements
        this.drawBackground();
        this.drawPlatforms();
        this.drawParticles();
        this.drawPlayer();
        
        this.ctx.restore();
        
        // Update UI
        this.scoreElement.textContent = `Score: ${this.score}`;
        const scorePercentage = Math.min((this.score / 1000) * 100, 100);
        this.scoreFillElement.style.height = `${scorePercentage}%`;
    }
    
    gameLoop() {
        if (!this.isGameOver) {
            this.updatePlayer();
            this.updatePlatforms();
            this.updateParticles();
            this.draw();
            
            requestAnimationFrame(() => this.gameLoop());
        }
    }
    
    startGame() {
        this.gameLoop();
    }
    
    gameOver() {
        this.isGameOver = true;
        this.finalScoreElement.textContent = this.score;
        this.gameOverElement.style.display = 'block';
    }
    
    restart() {
        this.gameOverElement.style.display = 'none';
        this.initGame();
        this.startGame();
    }
}

// Start the game when page loads
window.addEventListener('load', () => {
    new GatorJump();
});

// Handle window resize
window.addEventListener('resize', () => {
    const canvas = document.getElementById('gameCanvas');
    canvas.width = Math.min(window.innerWidth - 20, 400);
    canvas.height = Math.min(window.innerHeight - 100, 600);
});
