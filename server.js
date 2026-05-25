const express = require('express');
const path = require('path');
const SnapshotManager = require('./SnapshotManager');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const snapshotManager = new SnapshotManager('./data');

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: Date.now(),
        version: '1.0.0',
        message: '海洋酸化模拟服务正常运行'
    });
});

app.get('/api/statistics', (req, res) => {
    try {
        const stats = snapshotManager.getStatistics();
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/sessions', (req, res) => {
    try {
        const { playerName, scenario, ...metadata } = req.body;
        const sessionId = snapshotManager.createSession({
            playerName,
            scenario,
            ...metadata
        });
        res.json({
            success: true,
            data: { sessionId }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/sessions/:sessionId/snapshots', (req, res) => {
    try {
        const { sessionId } = req.params;
        const snapshot = snapshotManager.addSnapshot(sessionId, req.body);
        res.json({
            success: true,
            data: { snapshot }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/sessions/:sessionId/end', (req, res) => {
    try {
        const { sessionId } = req.params;
        const { finalScore } = req.body;
        const session = snapshotManager.endSession(sessionId, finalScore);
        res.json({
            success: true,
            data: { session }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/sessions', (req, res) => {
    try {
        const { limit = 50, offset = 0, status } = req.query;
        let sessions;
        
        if (status) {
            sessions = snapshotManager.getSessionsByStatus(status);
        } else {
            sessions = snapshotManager.getAllSessions(
                parseInt(limit),
                parseInt(offset)
            );
        }
        
        res.json({
            success: true,
            data: {
                sessions,
                count: sessions.length
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/sessions/:sessionId', (req, res) => {
    try {
        const { sessionId } = req.params;
        const session = snapshotManager.getSession(sessionId);
        
        if (!session) {
            return res.status(404).json({
                success: false,
                error: 'Session not found'
            });
        }
        
        res.json({
            success: true,
            data: { session }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/sessions/:sessionId/snapshots', (req, res) => {
    try {
        const { sessionId } = req.params;
        const snapshots = snapshotManager.getSessionSnapshots(sessionId);
        
        res.json({
            success: true,
            data: {
                snapshots,
                count: snapshots.length
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/sessions/:sessionId/snapshots/:sequence', (req, res) => {
    try {
        const { sessionId, sequence } = req.params;
        const snapshot = snapshotManager.getSnapshotAtSequence(
            sessionId,
            parseInt(sequence)
        );
        
        if (!snapshot) {
            return res.status(404).json({
                success: false,
                error: 'Snapshot not found'
            });
        }
        
        res.json({
            success: true,
            data: { snapshot }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/sessions/:sessionId/timeseries', (req, res) => {
    try {
        const { sessionId } = req.params;
        const { fields } = req.query;
        const fieldList = fields ? fields.split(',') : ['pH', 'saturation', 'health', 'surfaceRoughness'];
        
        const timeSeries = snapshotManager.getTimeSeriesData(sessionId, fieldList);
        
        res.json({
            success: true,
            data: timeSeries
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/sessions/:sessionId/export', (req, res) => {
    try {
        const { sessionId } = req.params;
        const { format = 'json' } = req.query;
        
        const exported = snapshotManager.exportSession(sessionId, format);
        
        if (format === 'csv') {
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename="session_${sessionId}.csv"`);
            res.send(exported);
        } else {
            res.json({
                success: true,
                data: exported
            });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.delete('/api/sessions/:sessionId', (req, res) => {
    try {
        const { sessionId } = req.params;
        snapshotManager.deleteSession(sessionId);
        
        res.json({
            success: true,
            message: 'Session deleted successfully'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/highscores', (req, res) => {
    try {
        const { limit = 10 } = req.query;
        const highScores = snapshotManager.getHighScores(parseInt(limit));
        
        res.json({
            success: true,
            data: { highScores }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/record', (req, res) => {
    try {
        const stats = snapshotManager.getStatistics();
        const highScore = stats.highScore;
        
        res.json({
            success: true,
            highScore,
            message: '请使用新的快照API: POST /api/sessions/:sessionId/snapshots'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

app.get('/api/conditions/default', (req, res) => {
    const Chemistry = require('./public/modules/Chemistry.js');
    res.json({
        success: true,
        data: Chemistry.getDefaultConditions()
    });
});

app.get('/api/conditions/preindustrial', (req, res) => {
    const Chemistry = require('./public/modules/Chemistry.js');
    res.json({
        success: true,
        data: Chemistry.getPreIndustrialConditions()
    });
});

app.get('/api/conditions/scenarios', (req, res) => {
    const Chemistry = require('./public/modules/Chemistry.js');
    res.json({
        success: true,
        data: {
            SSP1_26: Chemistry.getScenarioConditions('SSP1_26'),
            SSP2_45: Chemistry.getScenarioConditions('SSP2_45'),
            SSP5_85: Chemistry.getScenarioConditions('SSP5_85')
        }
    });
});

app.listen(PORT, () => {
    console.log(`🌊 海洋酸化模拟服务运行在 http://localhost:${PORT}`);
    console.log(`📊 API 文档: http://localhost:${PORT}/api/health`);
    console.log(`📁 数据目录: ./data`);
});
