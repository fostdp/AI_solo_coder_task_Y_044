class OceanRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        this.bubbles = [];
        this.initBubbles();
    }

    initBubbles() {
        for (let i = 0; i < 30; i++) {
            this.bubbles.push({
                x: Math.random() * this.width,
                y: this.height + Math.random() * 100,
                radius: 2 + Math.random() * 5,
                speed: 0.5 + Math.random() * 1.5,
                wobble: Math.random() * Math.PI * 2
            });
        }
    }

    updateBubbles() {
        this.bubbles.forEach(bubble => {
            bubble.y -= bubble.speed;
            bubble.x += Math.sin(bubble.wobble) * 0.5;
            bubble.wobble += 0.05;
            
            if (bubble.y < -bubble.radius * 2) {
                bubble.y = this.height + bubble.radius * 2;
                bubble.x = Math.random() * this.width;
            }
        });
    }

    drawWater(pH) {
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height);
        
        const blueIntensity = Math.map(pH, 7.0, 8.3, 0.4, 1);
        const r = Math.floor(30 + blueIntensity * 40);
        const g = Math.floor(100 + blueIntensity * 80);
        const b = Math.floor(150 + blueIntensity * 70);
        
        gradient.addColorStop(0, `rgb(${r + 50}, ${g + 50}, ${b + 30})`);
        gradient.addColorStop(0.5, `rgb(${r + 20}, ${g + 20}, ${b + 20})`);
        gradient.addColorStop(1, `rgb(${r}, ${g - 20}, ${b - 30})`);
        
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        this.ctx.lineWidth = 2;
        for (let i = 0; i < 5; i++) {
            const y = 100 + i * 120 + Math.sin(Date.now() / 1000 + i) * 10;
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            for (let x = 0; x < this.width; x += 10) {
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
        this.ctx.moveTo(0, this.height - 80);
        for (let x = 0; x <= this.width; x += 20) {
            this.ctx.lineTo(x, this.height - 80 + Math.sin(x / 30) * 10);
        }
        this.ctx.lineTo(this.width, this.height);
        this.ctx.lineTo(0, this.height);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.fillStyle = '#6B5344';
        for (let i = 0; i < 20; i++) {
            const x = Math.random() * this.width;
            const y = this.height - 60 + Math.random() * 40;
            const size = 3 + Math.random() * 6;
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, Math.PI * 2);
            this.ctx.fill();
        }
    }

    drawDissolveParticles(particles) {
        particles.forEach(p => {
            const alpha = p.life / p.maxLife;
            this.ctx.fillStyle = `rgba(245, 222, 179, ${alpha})`;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
            this.ctx.fill();
        });
    }

    drawDangerIndicator(saturation, centerX, centerY) {
        if (saturation < 1.2) {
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

    drawInfoOverlay(gameTime, co2Level, waterTemp) {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        this.ctx.fillRect(10, 10, 200, 60);
        this.ctx.strokeStyle = 'rgba(79, 195, 247, 0.5)';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(10, 10, 200, 60);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '14px Microsoft YaHei';
        this.ctx.fillText(`⏱ 游戏时间: ${Math.floor(gameTime / 60)}秒`, 20, 35);
        this.ctx.fillText(`💨 CO₂: ${co2Level} ppm | 🌡 ${waterTemp}°C`, 20, 58);
    }

    drawGameOver(score) {
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        this.ctx.fillStyle = '#ff6b6b';
        this.ctx.font = 'bold 36px Microsoft YaHei';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('🐚 贝壳已完全溶解！', this.width / 2, this.height / 2 - 30);
        
        this.ctx.fillStyle = '#fff';
        this.ctx.font = '24px Microsoft YaHei';
        this.ctx.fillText(`最终得分: ${score}`, this.width / 2, this.height / 2 + 10);
        this.ctx.fillText('点击「重置」按钮重新开始', this.width / 2, this.height / 2 + 50);
    }

    static create(canvas) {
        return new OceanRenderer(canvas);
    }
}

if (!Math.map) {
    Math.map = function(value, inMin, inMax, outMin, outMax) {
        return (value - inMin) * (outMax - outMin) / (inMax - inMin) + outMin;
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = OceanRenderer;
}
