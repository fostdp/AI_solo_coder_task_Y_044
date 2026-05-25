class Chemistry {
        constructor() {
            this.PRE_INDUSTRIAL_CO2 = 280;
            this.PRE_INDUSTRIAL_PH = 8.2;
            this.CURRENT_ATMOSPHERIC_CO2 = 420;
            this.MIN_CO2 = 180;
            this.MAX_CO2 = 2000;
            this.MAX_SATURATION = 4.5;
            this.MIN_SATURATION = 0.1;
            this.MIN_PH = 7.0;
            this.MAX_PH = 8.3;
            this.REFERENCE_TEMP = 15;
            this.TEMP_SENSITIVITY = 0.008;
            this.CO2_SENSITIVITY = 0.3;
            this.REVELLE_FACTOR = 10;
            this.SATURATION_COEFFICIENT = 0.7;
        }

        static getDefaultConditions() {
            return {
                co2: 420,
                temperature: 15,
                pH: 8.1,
                saturation: 3.5,
                description: '当前大气条件（IPCC 2024基准）'
            };
        }

        static getPreIndustrialConditions() {
            return {
                co2: 280,
                temperature: 14,
                pH: 8.2,
                saturation: 4.2,
                description: '工业革命前基准条件'
            };
        }

        static getScenarioConditions(scenario) {
            const scenarios = {
                SSP1_26: { co2: 450, temperature: 17, pH: 8.0, saturation: 3.0 },
                SSP2_45: { co2: 650, temperature: 19, pH: 7.85, saturation: 2.2 },
                SSP5_85: { co2: 1100, temperature: 22, pH: 7.65, saturation: 1.4 }
            };
            return scenarios[scenario] || scenarios.SSP2_45;
        }

    calculate(co2Level, waterTemp) {
        const effectiveCO2 = Math.max(this.MIN_CO2, Math.min(this.MAX_CO2, co2Level));
        const co2Ratio = effectiveCO2 / this.PRE_INDUSTRIAL_CO2;
        
        const tempCorrection = Math.exp((15 - waterTemp) * 0.023);
        
        const deltaPH = Math.log10(co2Ratio) * this.CO2_SENSITIVITY * tempCorrection;
        const pH = this.PRE_INDUSTRIAL_PH - deltaPH;
        const clampedPH = Math.max(this.MIN_PH, Math.min(this.MAX_PH, pH));

        const omegaBase = this.MAX_SATURATION * tempCorrection;
        const saturationFactor = 0.5;
        const saturation = omegaBase * Math.pow(10, (clampedPH - this.PRE_INDUSTRIAL_PH) * saturationFactor);
        const clampedSaturation = Math.max(this.MIN_SATURATION, Math.min(this.MAX_SATURATION, saturation));

        return {
            pH: parseFloat(clampedPH.toFixed(4)),
            saturation: parseFloat(clampedSaturation.toFixed(4)),
            co2Level: effectiveCO2,
            waterTemp,
            state: this.getState(clampedSaturation),
            deltaPH: parseFloat(deltaPH.toFixed(4)),
            temperatureCorrection: parseFloat(tempCorrection.toFixed(4))
        };
    }

    getState(saturation) {
        if (saturation >= 1.5) return 'stable';
        if (saturation >= 1.0) return 'warning';
        return 'dissolving';
    }

    getDissolutionThreshold() {
        return 1.5;
    }

    getCriticalPoint() {
        return 1.0;
    }

    static create() {
        return new Chemistry();
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Chemistry;
}
