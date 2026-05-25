const fs = require('fs');
const path = require('path');

class SnapshotManager {
    constructor(dataDir = './data') {
        this.dataDir = dataDir;
        this.snapshotsFile = path.join(this.dataDir, 'snapshots.json');
        this.sessionsFile = path.join(this.dataDir, 'sessions.json');
        this.ensureDataDir();
        this.initializeFiles();
    }

    ensureDataDir() {
        if (!fs.existsSync(this.dataDir)) {
            fs.mkdirSync(this.dataDir, { recursive: true });
        }
    }

    initializeFiles() {
        if (!fs.existsSync(this.snapshotsFile)) {
            fs.writeFileSync(this.snapshotsFile, JSON.stringify({
                version: '1.0.0',
                snapshots: [],
                created: Date.now()
            }, null, 2));
        }
        if (!fs.existsSync(this.sessionsFile)) {
            fs.writeFileSync(this.sessionsFile, JSON.stringify({
                version: '1.0.0',
                sessions: [],
                created: Date.now()
            }, null, 2));
        }
    }

    readSnapshots() {
        const data = JSON.parse(fs.readFileSync(this.snapshotsFile, 'utf8'));
        return data;
    }

    writeSnapshots(data) {
        fs.writeFileSync(this.snapshotsFile, JSON.stringify(data, null, 2));
    }

    readSessions() {
        const data = JSON.parse(fs.readFileSync(this.sessionsFile, 'utf8'));
        return data;
    }

    writeSessions(data) {
        fs.writeFileSync(this.sessionsFile, JSON.stringify(data, null, 2));
    }

    createSession(metadata = {}) {
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const session = {
            sessionId,
            startTime: Date.now(),
            endTime: null,
            status: 'active',
            snapshotCount: 0,
            metadata: {
                playerName: metadata.playerName || 'Anonymous',
                scenario: metadata.scenario || 'default',
                ...metadata
            },
            summary: null
        };
        
        const sessionsData = this.readSessions();
        sessionsData.sessions.push(session);
        this.writeSessions(sessionsData);
        
        return sessionId;
    }

    addSnapshot(sessionId, data) {
        const snapshot = {
            snapshotId: `snap_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            sessionId,
            timestamp: Date.now(),
            sequence: this.getNextSequenceNumber(sessionId),
            chemistry: {
                co2Level: data.co2Level,
                waterTemp: data.waterTemp,
                pH: data.pH,
                saturation: data.saturation,
                state: data.state || 'unknown'
            },
            shell: {
                health: data.shellHealth,
                dissolutionRate: data.dissolutionRate || 0,
                morphology: data.morphology || {
                    pitCount: 0,
                    avgPitRadius: 0,
                    totalPitArea: 0,
                    erosionRatio: 0,
                    surfaceRoughness: 1.0
                }
            },
            score: data.score || 0,
            gameTime: data.gameTime || 0
        };

        const snapshotsData = this.readSnapshots();
        snapshotsData.snapshots.push(snapshot);
        this.writeSnapshots(snapshotsData);

        this.updateSessionSnapshotCount(sessionId);

        return snapshot;
    }

    getNextSequenceNumber(sessionId) {
        const snapshotsData = this.readSnapshots();
        const sessionSnapshots = snapshotsData.snapshots.filter(s => s.sessionId === sessionId);
        return sessionSnapshots.length;
    }

    updateSessionSnapshotCount(sessionId) {
        const sessionsData = this.readSessions();
        const session = sessionsData.sessions.find(s => s.sessionId === sessionId);
        if (session) {
            session.snapshotCount = this.getNextSequenceNumber(sessionId);
            this.writeSessions(sessionsData);
        }
    }

    endSession(sessionId, finalScore = 0) {
        const sessionsData = this.readSessions();
        const session = sessionsData.sessions.find(s => s.sessionId === sessionId);
        
        if (session) {
            session.endTime = Date.now();
            session.status = 'completed';
            session.finalScore = finalScore;
            session.duration = (session.endTime - session.startTime) / 1000;
            
            const sessionSnapshots = this.getSessionSnapshots(sessionId);
            if (sessionSnapshots.length > 0) {
                session.summary = this.calculateSessionSummary(sessionSnapshots);
            }
            
            this.writeSessions(sessionsData);
        }
        
        return session;
    }

    calculateSessionSummary(snapshots) {
        const sorted = snapshots.sort((a, b) => a.sequence - b.sequence);
        const first = sorted[0];
        const last = sorted[sorted.length - 1];
        
        const avgPH = snapshots.reduce((sum, s) => sum + s.chemistry.pH, 0) / snapshots.length;
        const avgSaturation = snapshots.reduce((sum, s) => sum + s.chemistry.saturation, 0) / snapshots.length;
        const avgHealth = snapshots.reduce((sum, s) => sum + s.shell.health, 0) / snapshots.length;
        
        const lowSaturationTime = snapshots.filter(s => s.chemistry.saturation < 1.5).length;
        const criticalTime = snapshots.filter(s => s.chemistry.saturation < 1.0).length;
        
        const maxRoughness = Math.max(...snapshots.map(s => s.shell.morphology.surfaceRoughness));
        const finalPitCount = last.shell.morphology.pitCount;

        return {
            totalSnapshots: snapshots.length,
            initial: {
                pH: first.chemistry.pH,
                saturation: first.chemistry.saturation,
                health: first.shell.health
            },
            final: {
                pH: last.chemistry.pH,
                saturation: last.chemistry.saturation,
                health: last.shell.health
            },
            averages: {
                pH: parseFloat(avgPH.toFixed(4)),
                saturation: parseFloat(avgSaturation.toFixed(4)),
                health: parseFloat(avgHealth.toFixed(2))
            },
            metrics: {
                lowSaturationTime,
                criticalTime,
                maxRoughness: parseFloat(maxRoughness.toFixed(4)),
                finalPitCount
            },
            delta: {
                pH: parseFloat((last.chemistry.pH - first.chemistry.pH).toFixed(4)),
                saturation: parseFloat((last.chemistry.saturation - first.chemistry.saturation).toFixed(4)),
                health: parseFloat((last.shell.health - first.shell.health).toFixed(2))
            }
        };
    }

    getSessionSnapshots(sessionId) {
        const snapshotsData = this.readSnapshots();
        return snapshotsData.snapshots
            .filter(s => s.sessionId === sessionId)
            .sort((a, b) => a.sequence - b.sequence);
    }

    getSnapshotAtSequence(sessionId, sequence) {
        const snapshotsData = this.readSnapshots();
        return snapshotsData.snapshots.find(s => s.sessionId === sessionId && s.sequence === sequence);
    }

    getSession(sessionId) {
        const sessionsData = this.readSessions();
        return sessionsData.sessions.find(s => s.sessionId === sessionId);
    }

    getAllSessions(limit = 50, offset = 0) {
        const sessionsData = this.readSessions();
        return sessionsData.sessions
            .sort((a, b) => b.startTime - a.startTime)
            .slice(offset, offset + limit);
    }

    getSessionsByStatus(status) {
        const sessionsData = this.readSessions();
        return sessionsData.sessions.filter(s => s.status === status);
    }

    getHighScores(limit = 10) {
        const sessionsData = this.readSessions();
        return sessionsData.sessions
            .filter(s => s.status === 'completed' && s.finalScore)
            .sort((a, b) => b.finalScore - a.finalScore)
            .slice(0, limit)
            .map(s => ({
                sessionId: s.sessionId,
                score: s.finalScore,
                duration: s.duration,
                playerName: s.metadata.playerName,
                startTime: s.startTime,
                summary: s.summary
            }));
    }

    getTimeSeriesData(sessionId, fields = ['pH', 'saturation', 'health']) {
        const snapshots = this.getSessionSnapshots(sessionId);
        
        const timeSeries = {};
        fields.forEach(field => {
            timeSeries[field] = snapshots.map(s => {
                if (field === 'pH' || field === 'saturation') {
                    return { x: s.gameTime, y: s.chemistry[field] };
                } else if (field === 'health') {
                    return { x: s.gameTime, y: s.shell[field] };
                } else if (s.shell.morphology && s.shell.morphology[field] !== undefined) {
                    return { x: s.gameTime, y: s.shell.morphology[field] };
                }
                return null;
            }).filter(Boolean);
        });

        return {
            sessionId,
            count: snapshots.length,
            timeSeries
        };
    }

    deleteSession(sessionId) {
        let snapshotsData = this.readSnapshots();
        snapshotsData.snapshots = snapshotsData.snapshots.filter(s => s.sessionId !== sessionId);
        this.writeSnapshots(snapshotsData);

        let sessionsData = this.readSessions();
        sessionsData.sessions = sessionsData.sessions.filter(s => s.sessionId !== sessionId);
        this.writeSessions(sessionsData);

        return true;
    }

    exportSession(sessionId, format = 'json') {
        const session = this.getSession(sessionId);
        const snapshots = this.getSessionSnapshots(sessionId);

        if (format === 'csv') {
            return this.exportToCSV(snapshots);
        }

        return {
            session,
            snapshots,
            exportedAt: Date.now()
        };
    }

    exportToCSV(snapshots) {
        const headers = [
            'sequence',
            'timestamp',
            'gameTime',
            'co2Level',
            'waterTemp',
            'pH',
            'saturation',
            'shellHealth',
            'dissolutionRate',
            'pitCount',
            'surfaceRoughness',
            'score'
        ];

        const rows = snapshots.map(s => [
            s.sequence,
            s.timestamp,
            s.gameTime,
            s.chemistry.co2Level,
            s.chemistry.waterTemp,
            s.chemistry.pH,
            s.chemistry.saturation,
            s.shell.health,
            s.shell.dissolutionRate,
            s.shell.morphology.pitCount,
            s.shell.morphology.surfaceRoughness,
            s.score
        ].join(','));

        return [headers.join(','), ...rows].join('\n');
    }

    getStatistics() {
        const sessionsData = this.readSessions();
        const snapshotsData = this.readSnapshots();
        
        const completedSessions = sessionsData.sessions.filter(s => s.status === 'completed');
        const avgScore = completedSessions.length > 0
            ? completedSessions.reduce((sum, s) => sum + (s.finalScore || 0), 0) / completedSessions.length
            : 0;
        const avgDuration = completedSessions.length > 0
            ? completedSessions.reduce((sum, s) => sum + (s.duration || 0), 0) / completedSessions.length
            : 0;

        return {
            totalSessions: sessionsData.sessions.length,
            completedSessions: completedSessions.length,
            activeSessions: sessionsData.sessions.filter(s => s.status === 'active').length,
            totalSnapshots: snapshotsData.snapshots.length,
            averageScore: parseFloat(avgScore.toFixed(2)),
            averageDuration: parseFloat(avgDuration.toFixed(2)),
            highScore: completedSessions.length > 0
                ? Math.max(...completedSessions.map(s => s.finalScore || 0))
                : 0
        };
    }
}

module.exports = SnapshotManager;
