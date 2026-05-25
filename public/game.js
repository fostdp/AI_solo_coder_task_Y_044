class OceanAcidificationGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        this.isRunning = false;
        this.isPaused = false;
        this.animationId = null;
        
        this.co2Level = 410;
        this.waterTemp = 15;
        this.pH = 8.1;
        this.saturation = 3.2;
        this.shellHealth = 100;
        this.score = 0;
        this.highScore = 0;
        this.gameTime = 0;
        
        this.bubbles = [];
        this.particles = [];
        this.pits = [];
        
        this.initElements();
        this.initEventListeners();
        this.loadHighScore();
        this.initBubbles();
    }

    initElements() {
        this.co2Slider = document.getElementById('co2Slider');
        this.tempSlider = document.getElementById('tempSlider');
        this.co2Value = document.getElementById('co2Value');
        this.tempValue = document.getElementById('tempValue');
        this.phValue = document.getElementById('phValue');
        this.saturationValue = document.getElementById('saturationValue');
        this.healthValue = document.getElementById('healthValue');
        this.scoreValue = document.getElementById('scoreValue');
        this.highScoreElement = document.getElementById('highScore');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
    }

    initEventListeners() {
        this.co2Slider.addEventListener('input', (e) => {
            this.co2Level = parseInt(e.target.value);
            this.co2Value.textContent = `${this.co2Level} ppm`;
            this.calculateChemistry();
            this.updateDisplay();
        });

        this.tempSlider.addEventListener('input', (e) => {
            this.waterTemp = parseInt(e.target.value);
            this.tempValue.textContent = `${this.waterTemp} °C`;
            this.calculateChemistry();
            this.updateDisplay();
        });

        this.startBtn.addEventListener('click', () => this.startGame());
        this.pauseBtn.addEventListener('click', () => this.togglePause());
        this.resetBtn.addEventListener('click', () => this.resetGame());
    }

    calculateChemistry() {
        const preIndustrialCO2 = 280;
        const preIndustrialPH = 8.2;
        const minCO2 = 10;
        
        const effectiveCO2 = Math.max(minCO2, this.co2Level);
        const co2Ratio = effectiveCO2 / preIndustrialCO2;
        const tempFactor = 1 + (this.waterTemp - 15) * 0.008;
        
        this.pH = preIndustrialPH - (Math.log(co2Ratio) * 0.3) * tempFactor;
        this.pH = Math.max(7.0, Math.min(8.3, this.pH));
        
        const maxSaturation = 4.5;
        this.saturation = maxSaturation * Math.pow(10, (this.pH - 8.2) * 0.8);
        this.saturation = Math.max(0.1, Math.min(5.0, this.saturation));
    }

    initBubbles() {
        for (let i = 0; i < 30; i++) {
            this.bubbles.push({
                x: Math.random() * this.canvas.width,
                y: this.canvas.height + Math.random() * 100,
                radius: 2 + Math.random() * 5,
                speed: 0.5 + Math.random() * 1.5,
                wobble: Math.random() * Math.PI * 2
            });
        }
    }

    startGame() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.isPaused = false;
            this.gameLoop();
        } else if (this.isPaused) {
            this.isPaused = false;
        }
    }

    togglePause() {
        if (this.isRunning) {
            this.isPaused = !this.isPaused;
        }
    }

    resetGame() {
        this.isRunning = false;
        this.isPaused = false;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
        
        this.co2Level = 410;
        this.waterTemp = 15;
        this.shellHealth = 100;
        this.score = 0;
        this.gameTime = 0;
        this.pits = [];
        this.particles = [];
        
        this.co2Slider.value = 410;
        this.tempSlider.value = 15;
        this.co2Value.textContent = '410 ppm';
        this.tempValue.textContent = '15 °C';
        
        this.calculateChemistry();
        this.updateDisplay();
        this.draw();
    }

    gameLoop() {
        if (!this.isRunning || this.shellHealth <= 0) {
            if (this.shellHealth <= 0 && this.isRunning) {
                this.isRunning = false;
                this.saveRecord();
                this.showGameOver();
            }
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
            return;
        }

        if (!this.isPaused) {
            this.update();
        }
        
        this.draw();
        this.animationId = requestAnimationFrame(() => this.gameLoop());
    }

    showGameOver() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.font = 'bold 36px Microsoft YaHei';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🐚 贝壳已完全溶解！', this.canvas.width / 2, this.canvas.height / 2 - 30);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Microsoft YaHei';
        this.ctx.fillText(`最终得分: ${this.score}`, this.canvas.width / 2, this.canvas.height / 2 + 10);
        this.ctx.fillText('点击「重置」按钮重新开始', this.canvas.width / 2, this.canvas.height / 2 + 50);
    }

    update() {
        this.gameTime++;
        
        if (this.gameTime % 60 === 0) {
            const healthBonus = Math.max(0, (this.saturation - 1) * 2);
            this.score += Math.floor(healthBonus) + 1;
            
            this.saveRecord();
        }

        if (this.saturation < 1.5) {
            const dissolveRate = (1.5 - this.saturation) * 0.05;
            this.shellHealth -= dissolveRate;
            this.shellHealth = Math.max(0, this.shellHealth);
            
            if (Math.random() < dissolveRate * 2) {
                this.addPit();
            }
            
            if (Math.random() < dissolveRate) {
                this.addDissolveParticle();
            }
        } else if (this.saturation > 2.5 && this.shellHealth < 100) {
            this.shellHealth += (this.saturation - 2.5) * 0.02;
            this.shellHealth = Math.min(100, this.shellHealth);
        }

        this.updateBubbles();
        this.updateParticles();
        this.updatePits();
        this.updateDisplay();
    }

    addPit() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2 + 50;
        const angle = Math.random() * Math.PI * 2;
        const distance = 30 + Math.random() * 80;
        
        this.pits.push({
            x: centerX + Math.cos(angle) * distance,
            y: centerY + Math.sin(angle) * distance * 0.6,
            radius: 2 + Math.random() * 5,
            growthRate: 0.02 + Math.random() * 0.03,
            maxRadius: 8 + Math.random() * 12
        });
    }

    addDissolveParticle() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2 + 50;
        const angle = Math.random() * Math.PI * 2;
        const distance = 50 + Math.random() * 60;
        
        this.particles.push({
            x: centerX + Math.cos(angle) * distance,
            y: centerY + Math.sin(angle) * distance * 0.6,
            vx: (Math.random() - 0.5) * 2,
            vy: -1 - Math.random() * 2,
            life: 60 + Math.random() * 60,
            maxLife: 120,
            size: 2 + Math.random() * 4
        });
    }

    updateBubbles() {
        this.bubbles.forEach(bubble => {
            bubble.y -= bubble.speed;
            bubble.x += Math.sin(bubble.wobble) * 0.5;
            bubble.wobble += 0.05;
            
            if (bubble.y < -bubble.radius * 2) {
                bubble.y = this.canvas.height + bubble.radius * 2;
                bubble.x = Math.random() * this.canvas.width;
            }
        });
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
    }

    updatePits() {
        this.pits.forEach(pit => {
            if (pit.radius < pit.maxRadius) {
                pit.radius += pit.growthRate;
            }
        });
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.drawWater();
        this.drawBubbles();
        this.drawSeabed();
        this.drawShell();
        this.drawPits();
        this.drawParticles();
        this.drawInfoOverlay();
    }

    drawWater() {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        
        const blueIntensity = Math.map(this.pH, 7.0, 8.3, 0.4, 1);
        const r = Math.floor(30 + blueIntensity * 40);
        const g = Math.floor(100 + blueIntensity * 80);
        const b = Math.floor(150 + blueIntensity * 70);
        
        gradient.addColorStop(0, `rgb(${r + 50}, ${g + 50}, ${b + 30})`);
        gradient.addColorStop(0.5, `rgb(${r + 20}, ${g + 20}, ${b + 20})`);
        gradient.addColorStop(1, `rgb(${r}, ${g - 20}, ${b - 30})`);
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
            const y = 100 + i * 120 + Math.sin(Date.now() / 1000 + i) * 10;
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            for (let x = 0; x < this.canvas.width; x += 10) {
                this.ctx.lineTo(x, y + Math.sin(x / 50 + Date.now() / 500) * 5);
            }
            this.ctx.stroke();
        }
    }

    drawBubbles() {
        this.bubbles.forEach(bubble => {
            const gradient = this.ctx.createRadialGradient(
                bubble.x - bubble.radius * 0.3,
                bubble.y - bubble.radius * 0.3,
                0,
                bubble.x,
                bubble.y,
                bubble.radius
            );
            gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
            gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)');
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');
            
            this.ctx.beginPath();
            this.ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
            this.ctx.fillStyle = gradient;
            this.ctx.fill();
        });
    }

    drawSeabed() {
        this.ctx.fillStyle = '#8B7355';
        this.ctx.beginPath();
        this.ctx.moveTo(0, this.canvas.height - 80);
        for (let x = 0; x <= this.canvas.width; x += 20) {
            this.ctx.lineTo(x, this.canvas.height - 80 + Math.sin(x / 30) * 10);
        }
        this.ctx.lineTo(this.canvas.width, this.canvas.height);
        this.ctx.lineTo(0, this.canvas.height);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.fillStyle = '#6B5344';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * this.canvas.width;
            const y = this.canvas.height - 60 + Math.random() * 40;
            const size = 3 + Math.random() * 6;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawShell() {
        const centerX = this.canvas.width / 2;
        const centerY = this.canvas.height / 2 + 50;
        
        const healthScale = 0.7 + (this.shellHealth / 100) * 0.3;
        
        this.ctx.save();
        this.ctx.translate(centerX, centerY);
        this.ctx.scale(healthScale, healthScale);
        
        const shellGradient = this.ctx.createRadialGradient(0, -20, 0, 0, 0, 120);
        
        if (this.shellHealth > 70) {
            shellGradient.addColorStop(0, '#FFF8DC');
            shellGradient.addColorStop(0.5, '#F5DEB3');
            shellGradient.addColorStop(1, '#DEB887');
        } else if (this.shellHealth > 40) {
            shellGradient.addColorStop(0, '#E8E0D0');
            shellGradient.addColorStop(0.5, '#D8CEB3');
            shellGradient.addColorStop(1, '#C8B897');
        } else {
            shellGradient.addColorStop(0, '#D0C8B8');
            shellGradient.addColorStop(0.5, '#C0B8A8');
            shellGradient.addColorStop(1, '#A89888');
        }
        
        this.ctx.fillStyle = shellGradient;
        this.ctx.strokeStyle = '#8B7355';
        this.ctx.lineWidth = 2;
        
        this.ctx.beginPath();
        this.ctx.moveTo(0, -100);
        
        for (let i = 0; i <= 12; i++) {
            const angle = (i / 12) * Math.PI;
            const wave = Math.sin(i * 1.5) * 10;
            const x = Math.sin(angle) * (80 + wave);
            const y = Math.cos(angle) * 100 - 20;
            this.ctx.quadraticCurveTo(
                Math.sin(angle - 0.1) * (75 + wave),
                Math.cos(angle - 0.1) * 95 - 20,
                x, y
            );
        }
        
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.stroke();
        
        this.ctx.strokeStyle = 'rgba(139, 115, 85, 0.4)';
        this.ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
            this.ctx.beginPath();
            const scale = 1 - i * 0.15;
            for (let j = 0; j <= 12; j++) {
                const angle = (j / 12) * Math.PI;
                const wave = Math.sin(j * 1.5) * 8;
                const x = Math.sin(angle) * (70 + wave) * scale;
                const y = Math.cos(angle) * 90 * scale - 15;
                if (j === 0) {
                    this.ctx.moveTo(x, y);
                } else {
                    this.ctx.lineTo(x, y);
                }
            }
            this.ctx.stroke();
        }
        
        const hingeGradient = this.ctx.createRadialGradient(0, -90, 0, 0, -90, 25);
        hingeGradient.addColorStop(0, '#F5DEB3');
        hingeGradient.addColorStop(1, '#CD853F');
        
        this.ctx.fillStyle = hingeGradient;
        this.ctx.beginPath();
        this.ctx.ellipse(0, -90, 20, 25, 0, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
        
        this.ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        this.ctx.beginPath();
        this.ctx.ellipse(-25, -50, 15, 30, -0.3, 0, Math.PI * 2);
        this.ctx.fill();
        
        this.ctx.restore();
        
        if (this.saturation < 1.2) {
            const dangerGlow = Math.sin(Date.now() / 200) * 0.3 + 0.3;
            this.ctx.save();
            this.ctx.globalAlpha = dangerGlow;
            this.ctx.strokeStyle = '#FF4444';
            this.ctx.lineWidth = 4;
            this.ctx.beginPath();
            this.ctx.arc(centerX, centerY, 130, 0, Math.PI * 2);
            this.ctx.stroke();
            this.ctx.restore();
        }
    }

    drawPits() {
        this.pits.forEach(pit => {
            const pitGradient = this.ctx.createRadialGradient(
                pit.x, pit.y, 0,
                pit.x, pit.y, pit.radius
            );
            pitGradient.addColorStop(0, 'rgba(100, 80, 60, 0.9)');
            pitGradient.addColorStop(0.7, 'rgba(80, 60, 40, 0.7)');
            pitGradient.addColorStop(1, 'rgba(60, 40, 20, 0.3)');
            
            this.ctx.fillStyle = pitGradient;
            this.ctx.beginPath();
            this.ctx.arc(pit.x, pit.y, pit.radius, 0, Math.PI * 2);
            this.ctx.fill();
            
            this.ctx.fillStyle = 'rgba(40, 25, 10, 0.8)';
            this.ctx.beginPath();
            this.ctx.arc(pit.x + pit.radius * 0.2, pit.y + pit.radius * 0.2, pit.radius * 0.5, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    drawParticles() {
        this.particles.forEach(p => {
            const alpha = p.life / p.maxLife;
            this.ctx.fillStyle = `rgba(245, 222, 179, ${alpha})`;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    drawInfoOverlay() {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(10, 10, 200, 60);
        this.ctx.strokeStyle = 'rgba(79, 195, 247, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(10, 10, 200, 60);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '14px Microsoft YaHei';
        this.ctx.fillText(`⏱ 游戏时间: ${Math.floor(this.gameTime / 60)}秒`, 20, 35);
        this.ctx.fillText(`💨 CO₂: ${this.co2Level} ppm | 🌡 ${this.waterTemp}°C`, 20, 58);
    }

    updateDisplay() {
        this.phValue.textContent = this.pH.toFixed(2);
        this.saturationValue.textContent = this.saturation.toFixed(2);
        this.healthValue.textContent = `${Math.round(this.shellHealth)}%`;
        this.scoreValue.textContent = this.score;
        
        if (this.pH < 7.5) {
            this.phValue.style.color = '#ef5350';
        } else if (this.pH < 7.8) {
            this.phValue.style.color = '#ffb74d';
        } else {
            this.phValue.style.color = '#81c784';
        }
        
        if (this.saturation < 1) {
            this.saturationValue.style.color = '#ef5350';
        } else if (this.saturation < 2) {
            this.saturationValue.style.color = '#ffb74d';
        } else {
            this.saturationValue.style.color = '#64b5f6';
        }
        
        if (this.shellHealth < 30) {
            this.healthValue.style.color = '#ef5350';
        } else if (this.shellHealth < 60) {
            this.healthValue.style.color = '#ffb74d';
        } else {
            this.healthValue.style.color = '#81c784';
        }
    }

    async loadHighScore() {
        try {
            const response = await fetch('/api/data');
            const data = await response.json();
            this.highScore = data.highScore || 0;
            this.highScoreElement.textContent = this.highScore;
        } catch (e) {
            console.log('无法加载最高分:', e);
        }
    }

    getShellMorphology() {
        const pitCount = this.pits.length;
        const avgPitRadius = pitCount > 0 
            ? this.pits.reduce((sum, pit) => sum + pit.radius, 0) / pitCount 
            : 0;
        const totalPitArea = this.pits.reduce((sum, pit) => sum + Math.PI * pit.radius * pit.radius, 0);
        const shellArea = Math.PI * 100 * 80;
        const erosionRatio = totalPitArea / shellArea;
        const surfaceRoughness = 1.0 + erosionRatio * 5 + pitCount * 0.05;
        
        return {
            pitCount,
            avgPitRadius: parseFloat(avgPitRadius.toFixed(3)),
            totalPitArea: parseFloat(totalPitArea.toFixed(2)),
            erosionRatio: parseFloat(erosionRatio.toFixed(4)),
            surfaceRoughness: parseFloat(surfaceRoughness.toFixed(3))
        };
    }

    async saveRecord() {
        try {
            const morphology = this.getShellMorphology();
            const response = await fetch('/api/record', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    timestamp: Date.now(),
                    gameTime: this.gameTime,
                    co2Level: this.co2Level,
                    waterTemp: this.waterTemp,
                    pH: parseFloat(this.pH.toFixed(3)),
                    saturation: parseFloat(this.saturation.toFixed(3)),
                    shellHealth: parseFloat(this.shellHealth.toFixed(2)),
                    score: this.score,
                    morphology: morphology
                })
            });
            const data = await response.json();
            if (data.highScore > this.highScore) {
                this.highScore = data.highScore;
                this.highScoreElement.textContent = this.highScore;
            }
        } catch (e) {
            console.log('无法保存记录:', e);
        }
    }
}

if (!Math.map) {
    Math.map = function(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    };
}

const game = new OceanAcidificationGame();
game.draw();
