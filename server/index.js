const express = require('express');
const cors = require('cors');
const db = require('./db');
const { processPDF } = require('./pdfEngine');

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(cors());

app.get('/', (req, res) => {
    res.send('Signature Engine Backend is Running');
});

app.post('/sign-pdf', async (req, res) => {
    try {
        // Expect fields array
        const { pdfBase64, fields } = req.body;

        if (!pdfBase64 || !Array.isArray(fields)) {
            return res.status(400).json({ error: 'Missing pdfBase64 or fields array' });
        }

        const pdfBuffer = Buffer.from(pdfBase64.replace(/^data:application\/pdf;base64,/, ''), 'base64');

        // fields already contains type, value(base64 for img), x, y, w, h
        const result = await processPDF(pdfBuffer, fields);

        const pdfId = 'doc-' + Date.now();
        const stmt = db.prepare('INSERT INTO audit (pdfId, originalHash, signedHash) VALUES (?, ?, ?)');
        stmt.run(pdfId, result.log.originalHash, result.log.signedHash);
        stmt.finalize();

        res.json({
            signedPdfBase64: `data:application/pdf;base64,${result.signedPdfBuffer.toString('base64')}`,
            audit: { pdfId, ...result.log }
        });

    } catch (error) {
        console.error('Error signing PDF:', error);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

// Keep process alive just in case
setInterval(() => { }, 10000);

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
