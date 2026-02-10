const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { ethers } = require('ethers');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || 'BANKDATA.TXT';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// In-memory cache for account data
let accountsCache = [];
let lastModified = null;

// Helper function to parse BANKDATA.TXT
function parseDataFile() {
    try {
        // Use absolute path if DATA_FILE is already absolute, otherwise join with __dirname
        const filePath = path.isAbsolute(DATA_FILE) ? DATA_FILE : path.join(__dirname, DATA_FILE);

        if (!fs.existsSync(filePath)) {
            console.log(`BANKDATA.TXT not found at: ${filePath}`);
            return [];
        }

        const content = fs.readFileSync(filePath, 'utf-8');
        const lines = content.split('\n').filter(line => line.trim());

        // Skip header lines (first 2 lines)
        const dataLines = lines.slice(2);

        const accounts = dataLines.map(line => {
            // Clean up line and split by comma
            const cleaned = line.trim().replace(/[^\x20-\x7E]/g, '');
            const parts = cleaned.split(',');

            if (parts.length >= 3) {
                return {
                    accountId: parseInt(parts[0]) || 0,
                    transactionType: parts[1].trim(),
                    balance: parseInt(parts[2]) || 0,
                    lastUpdated: new Date().toISOString()
                };
            }
            return null;
        }).filter(acc => acc !== null);

        return accounts;
    } catch (error) {
        console.error('Error parsing data file:', error);
        return [];
    }
}

// Watch for file changes
function watchDataFile() {
    // Use absolute path if DATA_FILE is already absolute, otherwise join with __dirname
    const filePath = path.isAbsolute(DATA_FILE) ? DATA_FILE : path.join(__dirname, DATA_FILE);

    fs.watch(filePath, (eventType, filename) => {
        if (eventType === 'change') {
            console.log('BANKDATA.TXT changed, reloading...');
            updateCache();
        }
    });
}

// Update cache
function updateCache() {
    accountsCache = parseDataFile();
    lastModified = new Date().toISOString();
    console.log(`Cache updated: ${accountsCache.length} accounts loaded`);
}

// Initialize cache
updateCache();

// Watch file for changes
try {
    watchDataFile();
} catch (error) {
    console.log('File watching not available, will rely on manual refresh');
}

// ==================== API ROUTES ====================

// Get all accounts
app.get('/api/accounts', (req, res) => {
    res.json({
        success: true,
        data: accountsCache,
        lastUpdated: lastModified,
        count: accountsCache.length
    });
});

// Get specific account
app.get('/api/accounts/:id', (req, res) => {
    const accountId = parseInt(req.params.id);
    const account = accountsCache.find(acc => acc.accountId === accountId);

    if (account) {
        res.json({
            success: true,
            data: account
        });
    } else {
        res.status(404).json({
            success: false,
            message: 'Account not found'
        });
    }
});

// Refresh data from file
app.post('/api/refresh', (req, res) => {
    updateCache();
    res.json({
        success: true,
        message: 'Data refreshed successfully',
        count: accountsCache.length
    });
});

// Get blockchain contract info
app.get('/api/blockchain/info', (req, res) => {
    try {
        const contractInfoPath = path.join(__dirname, 'contract-info.json');

        if (fs.existsSync(contractInfoPath)) {
            const contractInfo = JSON.parse(fs.readFileSync(contractInfoPath, 'utf-8'));
            res.json({
                success: true,
                data: contractInfo
            });
        } else {
            res.status(404).json({
                success: false,
                message: 'Contract not deployed yet. Run: npm run deploy'
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Push current data to blockchain
app.post('/api/blockchain/push', async (req, res) => {
    try {
        const contractInfoPath = path.join(__dirname, 'contract-info.json');

        if (!fs.existsSync(contractInfoPath)) {
            return res.status(400).json({
                success: false,
                message: 'Contract not deployed. Run: npm run deploy'
            });
        }

        const contractInfo = JSON.parse(fs.readFileSync(contractInfoPath, 'utf-8'));

        // Connect to blockchain
        const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_URL);
        const signer = await provider.getSigner();

        // Load contract
        const contract = new ethers.Contract(
            contractInfo.address,
            contractInfo.abi,
            signer
        );

        // Push each account to blockchain
        const results = [];
        for (const account of accountsCache) {
            const tx = await contract.addTransaction(
                account.accountId,
                account.transactionType,
                account.balance
            );
            await tx.wait();
            results.push({
                accountId: account.accountId,
                txHash: tx.hash
            });
        }

        res.json({
            success: true,
            message: `Pushed ${results.length} records to blockchain`,
            transactions: results
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Get blockchain data
app.get('/api/blockchain/data', async (req, res) => {
    try {
        const contractInfoPath = path.join(__dirname, 'contract-info.json');

        if (!fs.existsSync(contractInfoPath)) {
            return res.status(400).json({
                success: false,
                message: 'Contract not deployed'
            });
        }

        const contractInfo = JSON.parse(fs.readFileSync(contractInfoPath, 'utf-8'));

        const provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_URL);
        const contract = new ethers.Contract(
            contractInfo.address,
            contractInfo.abi,
            provider
        );

        // Get all transactions
        const allTransactions = await contract.getAllTransactions();

        const formatted = allTransactions.map(tx => ({
            accountId: Number(tx.accountId),
            transactionType: tx.txType,
            balance: Number(tx.balance),
            timestamp: Number(tx.timestamp),
            date: new Date(Number(tx.timestamp) * 1000).toISOString()
        }));

        res.json({
            success: true,
            data: formatted,
            count: formatted.length
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        message: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Start server
app.listen(PORT, () => {
    console.log('=================================================');
    console.log('   BLOCKCHAIN BANKING SYSTEM - Backend Server   ');
    console.log('=================================================');
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Loaded ${accountsCache.length} accounts from ${DATA_FILE}`);
    console.log('=================================================');
});
