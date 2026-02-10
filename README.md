# 🏦 Blockchain Banking System

A modern web frontend and blockchain integration for an **x86 assembly-based banking system**.

## 🌟 Features

- ✨ **Beautiful Modern UI** - Premium design with glassmorphism and smooth animations
- 📊 **Real-time Dashboard** - Live account data from BANKDATA.TXT
- ⛓️ **Blockchain Integration** - Immutable transaction records on Ethereum
- 🔄 **Auto-refresh** - Data updates every 3 seconds
- 📱 **Responsive Design** - Works on desktop, tablet, and mobile

---

## 🏗️ Architecture

```
Assembly Program (mycodebro.asm)
    ↓ writes to
BANKDATA.TXT (CSV Data)
    ↓ reads from
Node.js Backend (Express API)
    ↓ serves
Web Frontend (HTML/CSS/JS)
    ↓ pushes to
Ethereum Blockchain (Hardhat Local Network)
```

---

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **npm** (comes with Node.js)
- **Assembly program** (mycodebro.asm) - for creating banking data
- **DOSBox** or **emu8086** - for running assembly program

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Blockchain Network

Open a **new terminal** and run:

```bash
npm run blockchain
```

Keep this terminal running. You should see:
```
Started HTTP and WebSocket JSON-RPC server at http://127.0.0.1:8545/
```

### 3. Deploy Smart Contract

In another terminal, run:

```bash
npm run deploy
```

You should see:
```
✅ BankingSystem deployed to: 0x...
✅ Initialized X records on blockchain
```

### 4. Start Backend Server

```bash
npm start
```

You should see:
```
Server running on http://localhost:3000
Loaded X accounts from BANKDATA.TXT
```

### 5. Open Web Interface

Open your browser and go to:
```
http://localhost:3000
```

---

## 🎮 Using the Assembly Program

### Create Banking Data

1. Run your assembly program (mycodebro.asm) in DOSBox or emu8086
2. Use the banking system menu:
   - **1** - Create Account
   - **2** - Deposit Amount
   - **3** - Withdraw Amount
   - **5** - Transfer Funds
   - **9** - Export to Blockchain (creates/updates BANKDATA.TXT)
   - **0** - Exit

3. Select option **9** to export data to BANKDATA.TXT
4. The web interface will automatically detect and display the updated data!

---

## 📁 File Structure

```
adldproj/
├── mycodebro.asm           # Assembly banking program
├── BANKDATA.TXT            # Banking data (created by assembly program)
├── package.json            # Node.js dependencies
├── server.js               # Express backend API
├── hardhat.config.js       # Hardhat configuration
├── .env                    # Environment variables
│
├── contracts/
│   └── BankingSystem.sol   # Smart contract
│
├── scripts/
│   └── deploy.js           # Deployment script
│
└── public/
    ├── index.html          # Main web page
    ├── css/
    │   └── styles.css      # Premium styling
    └── js/
        └── app.js          # Frontend logic
```

---

## 🔌 API Endpoints

### Accounts API
- `GET /api/accounts` - Get all accounts
- `GET /api/accounts/:id` - Get specific account
- `POST /api/refresh` - Refresh data from file

### Blockchain API
- `GET /api/blockchain/info` - Get contract info
- `POST /api/blockchain/push` - Push data to blockchain
- `GET /api/blockchain/data` - Get blockchain records

### Health Check
- `GET /api/health` - Server health status

---

## 💡 How It Works

### Data Flow

1. **Assembly Program → BANKDATA.TXT**
   - User performs banking operations
   - Exports data to BANKDATA.TXT in CSV format

2. **Backend Reads File**
   - Express server watches BANKDATA.TXT for changes
   - Parses CSV data and caches in memory
   - Exposes data via REST API

3. **Frontend Displays Data**
   - Fetches account data from API
   - Auto-refreshes every 3 seconds
   - Beautiful cards show account balances

4. **Blockchain Storage**
   - User clicks "Push to Blockchain"
   - Backend sends transactions to smart contract
   - Data stored immutably on Ethereum
   - Frontend displays blockchain records

---

## 🎨 Features Showcase

### Dashboard Stats
- 📊 Total Accounts
- 💰 Total Balance
- ⛓️ Blockchain Records
- 🕐 Last Updated Time

### Account Cards
- Account number and status
- Current balance with gradient styling
- Last transaction type
- Smooth hover animations

### Blockchain Explorer
- Complete transaction history
- Timestamp and date
- Transaction type badges
- Immutable record verification

---

## 🐛 Troubleshooting

### Issue: "Contract not deployed"
**Solution**: Run `npm run blockchain` in one terminal, then `npm run deploy` in another.

### Issue: "BANKDATA.TXT not found"
**Solution**: Run the assembly program and select option 9 to export data.

### Issue: Port 3000 already in use
**Solution**: Change `PORT=3000` in `.env` file to another port.

### Issue: Blockchain connection failed
**Solution**: Make sure Hardhat network is running (`npm run blockchain`).

---

## 🔧 Configuration

Edit `.env` file to customize:

```env
PORT=3000                           # Backend server port
BLOCKCHAIN_URL=http://127.0.0.1:8545  # Blockchain RPC URL
DATA_FILE=BANKDATA.TXT              # Data file name
```

---

## 📊 BANKDATA.TXT Format

```
BLOCKCHAIN BANKING DATA
ACC,TYPE,BALANCE
0,D,50
1,D,30
```

- **ACC**: Account number (0-4)
- **TYPE**: Transaction type (C=Create, D=Deposit, W=Withdraw, T=Transfer, N=None)
- **BALANCE**: Current balance

---

## 🎯 Development Workflow

### Full Development Cycle

1. **Terminal 1**: Start blockchain
   ```bash
   npm run blockchain
   ```

2. **Terminal 2**: Deploy contract (after blockchain starts)
   ```bash
   npm run deploy
   ```

3. **Terminal 3**: Start backend
   ```bash
   npm start
   ```

4. **DOSBox/emu8086**: Run assembly program
   - Perform banking operations
   - Export to BANKDATA.TXT

5. **Browser**: View at http://localhost:3000
   - See real-time updates
   - Push data to blockchain

---

## 🚀 Advanced Usage

### Re-deploy Contract with Fresh Data

```bash
# Stop blockchain (Ctrl+C in Terminal 1)
# Start fresh blockchain
npm run blockchain

# In new terminal
npm run deploy
```

### Manual Data Refresh

Click the "Refresh" button in the UI or call:
```bash
curl -X POST http://localhost:3000/api/refresh
```

### View Blockchain Data via API

```bash
curl http://localhost:3000/api/blockchain/data
```

---

## 🎨 UI Customization

Edit `public/css/styles.css` to customize:
- Color scheme (`:root` variables)
- Animations
- Layout
- Typography

---

## 📝 License

MIT License - Feel free to use for educational purposes!

---

## 🙌 Credits

- **Assembly Program**: Original banking system in x86 assembly
- **Frontend**: HTML/CSS/JavaScript with modern design patterns
- **Blockchain**: Ethereum with Hardhat and Solidity
- **Backend**: Node.js with Express

---

## 📞 Support

For issues or questions:
1. Check the troubleshooting section
2. Verify all terminals are running
3. Check console logs for errors

---

**Enjoy your blockchain-powered banking system! 🎉**
