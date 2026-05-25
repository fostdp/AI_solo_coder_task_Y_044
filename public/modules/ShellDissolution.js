class ShellDissolution {
    constructor() {
        this.health = 100;
        this.pits = [];
        this.dissolutionRate = 0;
        this.DISSOLUTION_THRESHOLD = 1.5;
        this.BASE_DISSOLUTION_RATE = 0.05;
        this.TEMP_ACCELERATION_FACTOR = 0.02;
        this.PIT_GROWTH_RATE = 0.02;
        this.PIT_PROBABILITY_BASE = 0.3;
        this.SHELL_AREA = Math.PI * 100 * 80;
    }

    reset() {
        this.health = 100;
        this.pits = [];
        this.dissolutionRate = 0;
    }

    update(saturation, waterTemp, deltaTime = 1) {
        if (saturation >= this.DISSOLUTION_THRESHOLD) {
            this.dissolutionRate = 0;
            if (this.health < 100) {
                this.health += (saturation - this.DISSOLUTION_THRESHOLD) * 0.02 * deltaTime;
                this.health = Math.min(100, this.health);
            }
            return this.getState();
        }

        const tempFactor = 1 + (waterTemp - 15) * this.TEMP_ACCELERATION_FACTOR;
        this.dissolutionRate = (this.DISSOLUTION_THRESHOLD - saturation) * this.BASE_DISSOLUTION_RATE * Math.max(1, tempFactor);
        
        this.health -= this.dissolutionRate * deltaTime;
        this.health = Math.max(0, this.health);

        this.updatePits(deltaTime);

        if (Math.random() < this.dissolutionRate * this.PIT_PROBABILITY_BASE * deltaTime) {
            this.addPit();
        }

        return this.getState();
    }

    addPit() {
        const angle = Math.random() * Math.PI * 2;
        const distance = 30 + Math.random() * 80;
        
        this.pits.push({
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance * 0.6,
            radius: 2 + Math.random() * 5,
            growthRate: this.PIT_GROWTH_RATE + Math.random() * 0.03,
            maxRadius: 8 + Math.random() * 12
        });
    }

    updatePits(deltaTime) {
        this.pits.forEach(pit => {
            if (pit.radius < pit.maxRadius) {
                pit.radius += pit.growthRate * deltaTime;
            }
        });
    }

    getMorphology() {
        const pitCount = this.pits.length;
        const avgPitRadius = pitCount > 0 
            ? this.pits.reduce((sum, pit) => sum + pit.radius, 0) / pitCount 
            : 0;
        const totalPitArea = this.pits.reduce((sum, pit) => sum + Math.PI * pit.radius * pit.radius, 0);
        const erosionRatio = totalPitArea / this.SHELL_AREA;
        const surfaceRoughness = 1.0 + erosionRatio * 5 + pitCount * 0.05;

        return {
            pitCount,
            avgPitRadius: parseFloat(avgPitRadius.toFixed(3)),
            totalPitArea: parseFloat(totalPitArea.toFixed(2)),
            erosionRatio: parseFloat(erosionRatio.toFixed(4)),
            surfaceRoughness: parseFloat(surfaceRoughness.toFixed(3))
        };
    }

    getState() {
        return {
            health: parseFloat(this.health.toFixed(2)),
            dissolutionRate: parseFloat(this.dissolutionRate.toFixed(4)),
            isDissolving: this.dissolutionRate > 0,
            isAlive: this.health > 0,
            morphology: this.getMorphology()
        };
    }

    getHealthColor() {
        if (this.health >= 70) return '#FFF8DC';
        if (this.health >= 40) return '#E8E0D0';
        return '#D0C8B8';
    }

    render(ctx, centerX, centerY) {
        const healthScale = 0.7 + (this.health / 100) * 0.3;
        
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.scale(healthScale, healthScale);

        const shellGradient = ctx.createRadialGradient(0, -20, 0, 0, 0, 120);
        const baseColor = this.getHealthColor();
        shellGradient.addColorStop(0, baseColor);
        shellGradient.addColorStop(0.5, this.lightenColor(baseColor, -10));
        shellGradient.addColorStop(1, this.lightenColor(baseColor, -20));

        ctx.fillStyle = shellGradient;
        ctx.strokeStyle = '#8B7355';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, -100);
        for (let i = 0; i <= 12; i++) {
            const angle = (i / 12) * Math.PI;
            const wave = Math.sin(i * 1.5) * 10;
            const x = Math.sin(angle) * (80 + wave);
            const y = Math.cos(angle) * 100 - 20;
            ctx.quadraticCurveTo(
                Math.sin(angle - 0.1) * (75 + wave),
                Math.cos(angle - 0.1) * 95 - 20,
                x, y
            );
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(139, 115, 85, 0.4)';
        ctx.lineWidth = 1;
        for (let i = 1; i <= 5; i++) {
            ctx.beginPath();
            const scale = 1 - i * 0.15;
            for (let j = 0; j <= 12; j++) {
                const angle = (j / 12) * Math.PI;
                const wave = Math.sin(j * 1.5) * 8;
                const x = Math.sin(angle) * (70 + wave) * scale;
                const y = Math.cos(angle) * 90 * scale - 15;
                if (j === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();
        }

        this.renderPits(ctx);

        const hingeGradient = ctx.createRadialGradient(0, -90, 0, 0, -90, 25);
        hingeGradient.addColorStop(0, '#F5DEB3');
        hingeGradient.addColorStop(1, '#CD853F');
        
        ctx.fillStyle = hingeGradient;
        ctx.beginPath();
        ctx.ellipse(0, -90, 20, 25, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#8B4513';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.beginPath();
        ctx.ellipse(-25, -50, 15, 30, -0.3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    renderPits(ctx) {
        this.pits.forEach(pit => {
            const pitGradient = ctx.createRadialGradient(
                pit.x, pit.y, 0,
                pit.x, pit.y, pit.radius
            );
            pitGradient.addColorStop(0, 'rgba(100, 80, 60, 0.9)');
            pitGradient.addColorStop(0.7, 'rgba(80, 60, 40, 0.7)');
            pitGradient.addColorStop(1, 'rgba(60, 40, 20, 0.3)');

            ctx.fillStyle = pitGradient;
            ctx.beginPath();
            ctx.arc(pit.x, pit.y, pit.radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(40, 25, 10, 0.8)';
            ctx.beginPath();
            ctx.arc(pit.x + pit.radius * 0.2, pit.y + pit.radius * 0.2, pit.radius * 0.5, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    lightenColor(color, percent) {
        const num = parseInt(color.replace('#', ''), 16);
        const amt = Math.round(2.55 * percent);
        const R = (num >> 16) + amt;
        const G = (num >> 8 & 0x00FF) + amt;
        const B = (num & 0x0000FF) + amt;
        return '#' + (0x1000000 + 
            (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
            (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
            (B < 255 ? B < 1 ? 0 : B : 255)
        ).toString(16).slice(1);
    }

    static create() {
        return new ShellDissolution();
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ShellDissolution;
}
