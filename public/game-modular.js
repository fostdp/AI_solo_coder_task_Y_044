class OceanAcidificationGame {
    constructor() {
        this.initModules();
        this.initState();
        this.initUI();
        this.start();
    }

    initModules() {
        this.chemistry = Chemistry.create();
        this.shell = ShellDissolution.create();
        
        const canvas = document.getElementById('gameCanvas');
        this.renderer = OceanRenderer.create(canvas);
        this.ctx = this.renderer.ctx;
    }

    async initState() {
        this.co2Level = 420;
        this.waterTemp = 15;
        this.chemistryResult = this.chemistry.calculate(this.co2Level, this.waterTemp);
        this.shellState = this.shell.getState();
        this.score = 0;
        this.highScore = 0;
        this.gameTime = 0;
        this.isRunning = false;
        this.isPaused = false;
        this.animationId = null;
        this.particles = [];
        
        this.sessionId = null;
        this.snapshotInterval = 60;
        this.lastSnapshotTime = 0;
        
        await this.initSession();
        await this.loadHighScores();
    }

    async initSession() {
        try {
            const response = await fetch('/api/sessions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    playerName: 'Player',
                    scenario: 'default',
                    initialConditions: {
                        co2: this.co2Level,
                        temperature: this.waterTemp
                    }
                })
            });
            const data = await response.json();
            if (data.success) {
                this.sessionId = data.data.sessionId;
                console.log('✅ 会话已创建:', this.sessionId);
            }
        } catch (e) {
            console.log('无法创建会话:', e);
        }
    }

    async loadHighScores() {
        try {
            const response = await fetch('/api/highscores?limit=5');
            const data = await response.json();
            if (data.success && data.data.highScores.length > 0) {
                this.highScore = data.data.highScores[0].score;
                if (this.highScoreElement) {
                    this.highScoreElement.textContent = this.highScore;
                }
            }
        } catch (e) {
            console.log('无法加载高分:', e);
        }
    }

    initUI() {
        this.co2Slider = document.getElementById('co2Slider');
        this.co2Value = document.getElementById('co2Value');
        this.tempSlider = document.getElementById('tempSlider');
        this.tempValue = document.getElementById('tempValue');
        this.pHDisplay = document.getElementById('pHDisplay');
        this.saturationDisplay = document.getElementById('saturationDisplay');
        this.healthDisplay = document.getElementById('healthDisplay');
        this.scoreDisplay = document.getElementById('scoreDisplay');
        this.highScoreElement = document.getElementById('highScore');
        this.startBtn = document.getElementById('startBtn');
        this.resetBtn = document.getElementById('resetBtn');

        this.co2Slider.addEventListener('input', (e) => {
            this.co2Level = parseInt(e.target.value);
            this.co2Value.textContent = `${this.co2Level} ppm`;
            this.updateChemistry();
        });

        this.tempSlider.addEventListener('input', (e) => {
            this.waterTemp = parseInt(e.target.value);
            this.tempValue.textContent = `${this.waterTemp}°C`;
            this.updateChemistry();
        });

        this.startBtn.addEventListener('click', () => this.togglePause());
        this.resetBtn.addEventListener('click', () => this.reset());

        this.updateUIDisplays();
    }

    updateChemistry() {
        this.chemistryResult = this.chemistry.calculate(this.co2Level, this.waterTemp);
        this.updateUIDisplays();
    }

    updateUIDisplays() {
        this.pHDisplay.textContent = this.chemistryResult.pH.toFixed(2);
        this.saturationDisplay.textContent = this.chemistryResult.saturation.toFixed(2);
        this.healthDisplay.textContent = `${this.shellState.health.toFixed(1)}%`;
        this.scoreDisplay.textContent = this.score;
        this.highScoreElement.textContent = this.highScore;

        const healthPercent = this.shellState.health;
        if (healthPercent >= 60) {
            this.healthDisplay.className = 'health-value good';
        } else if (healthPercent >= 30) {
            this.healthDisplay.className = 'health-value medium';
        } else {
            this.healthDisplay.className = 'health-value critical';
        }

        if (this.chemistryResult.state === 'stable') {
            this.saturationDisplay.style.color = '#81C784';
        } else if (this.chemistryResult.state === 'warning') {
            this.saturationDisplay.style.color = '#FFB74D';
        } else {
            this.saturationDisplay.style.color = '#E57373';
        }
    }

    start() {
        this.isRunning = true;
        this.startBtn.textContent = '暂停';
        this.gameLoop();
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        this.startBtn.textContent = this.isPaused ? '继续' : '暂停';
    }

    async reset() {
        if (this.sessionId) {
            await this.endSession();
        }
        
        this.co2Level = 420;
        this.waterTemp = 15;
        this.co2Slider.value = 420;
        this.tempSlider.value = 15;
        this.co2Value.textContent = '420 ppm';
        this.tempValue.textContent = '15°C';
        
        this.shell.reset();
        this.score = 0;
        this.gameTime = 0;
        this.particles = [];
        this.lastSnapshotTime = 0;
        
        await this.initSession();
        
        this.updateChemistry();
        this.shellState = this.shell.getState();
        this.updateUIDisplays();
        
        if (!this.isRunning) {
            this.start();
        }
    }

    async gameLoop() {
        if (!this.isRunning || this.shellState.health <= 0) {
            if (this.shellState.health <= 0 && this.isRunning) {
                this.isRunning = false;
                await this.saveSnapshot();
                await this.endSession();
                this.renderer.drawGameOver(this.score);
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

    update() {
        this.gameTime++;
        
        this.shellState = this.shell.update(
            this.chemistryResult.saturation,
            this.waterTemp
        );
        
        if (this.shellState.isDissolving) {
            this.addDissolveParticles();
        }
        
        this.updateParticles();
        
        if (this.gameTime % 60 === 0) {
            const healthBonus = Math.max(0, (this.chemistryResult.saturation - 1) * 2);
            this.score += Math.floor(healthBonus) + 1;
        }
        
        if (this.gameTime % this.snapshotInterval === 0 && this.sessionId) {
            this.saveSnapshot();
        }
        
        this.updateUIDisplays();
    }

    async saveSnapshot() {
        if (!this.sessionId) return;
        
        try {
            await fetch(`/api/sessions/${this.sessionId}/snapshots`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    co2Level: this.co2Level,
                    waterTemp: this.waterTemp,
                    pH: this.chemistryResult.pH,
                    saturation: this.chemistryResult.saturation,
                    state: this.chemistryResult.state,
                    shellHealth: this.shellState.health,
                    dissolutionRate: this.shellState.dissolutionRate,
                    morphology: this.shellState.morphology,
                    score: this.score,
                    gameTime: this.gameTime
                })
            });
        } catch (e) {
            console.log('无法保存快照:', e);
        }
    }

    async endSession() {
        if (!this.sessionId) return;
        
        try {
            await fetch(`/api/sessions/${this.sessionId}/end`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ finalScore: this.score })
            });
            console.log('✅ 会话已结束:', this.sessionId);
        } catch (e) {
            console.log('无法结束会话:', e);
        }
    }

    addDissolveParticles() {
        if (Math.random() < 0.3) {
            const centerX = this.renderer.width / 2;
            const centerY = this.renderer.height / 2;
            const angle = Math.random() * Math.PI * 2;
            const distance = 50 + Math.random() * 50;
            
            this.particles.push({
                x: centerX + Math.cos(angle) * distance,
                y: centerY + Math.sin(angle) * distance,
                vx: Math.cos(angle) * 0.5,
                vy: -1 - Math.random() * 1,
                size: 2 + Math.random() * 3,
                life: 1,
                maxLife: 1
            });
        }
    }

    updateParticles() {
        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life -= 0.01;
            return p.life > 0;
        });
    }

    draw() {
        const centerX = this.renderer.width / 2;
        const centerY = this.renderer.height / 2;
        
        this.renderer.drawWater(this.chemistryResult.pH);
        this.renderer.drawSeabed();
        this.renderer.updateBubbles();
        this.renderer.drawBubbles();
        this.renderer.drawDissolveParticles(this.particles);
        this.renderer.drawDangerIndicator(this.chemistryResult.saturation, centerX, centerY);
        
        this.shell.render(this.ctx, centerX, centerY);
        
        this.renderer.drawInfoOverlay(this.gameTime, this.co2Level, this.waterTemp);
    }

}

document.addEventListener('DOMContentLoaded', () => {
    new OceanAcidificationGame();
});
