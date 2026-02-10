const fs = require('fs');
const path = require('path');

async function main() {
    console.log('=================================================');
    console.log('   Deploying BankingSystem Smart Contract...   ');
    console.log('=================================================');

    // Get the contract factory
    const BankingSystem = await ethers.getContractFactory("BankingSystem");

    // Deploy the contract
    console.log('Deploying contract...');
    const bankingSystem = await BankingSystem.deploy();

    await bankingSystem.waitForDeployment();

    const contractAddress = await bankingSystem.getAddress();

    console.log('✅ BankingSystem deployed to:', contractAddress);

    // Save contract info to file
    // Get ABI in JSON format
    const abi = JSON.parse(BankingSystem.interface.formatJson());

    const contractInfo = {
        address: contractAddress,
        abi: abi,
        deployedAt: new Date().toISOString(),
        network: 'localhost'
    };

    const contractInfoPath = path.join(__dirname, '..', 'contract-info.json');
    fs.writeFileSync(
        contractInfoPath,
        JSON.stringify(contractInfo, null, 2)
    );

    // Also save a readable version
    const readableInfo = {
        address: contractAddress,
        deployedAt: contractInfo.deployedAt,
        network: contractInfo.network
    };

    const readablePath = path.join(__dirname, '..', 'contract-address.json');
    fs.writeFileSync(
        readablePath,
        JSON.stringify(readableInfo, null, 2)
    );

    console.log('📝 Contract info saved to contract-info.json');
    console.log('📝 Contract address saved to contract-address.json');
    console.log('=================================================');
    console.log('Deployment Summary:');
    console.log(`  Address: ${contractAddress}`);
    console.log(`  Network: localhost (Hardhat)`);
    console.log(`  Chain ID: 1337`);
    console.log('=================================================');

    // Optional: Initialize with existing data
    console.log('\nChecking for existing BANKDATA.TXT...');
    const dataFilePath = path.join(__dirname, '..', 'BANKDATA.TXT');

    if (fs.existsSync(dataFilePath)) {
        console.log('Found BANKDATA.TXT, initializing blockchain with existing data...');

        const content = fs.readFileSync(dataFilePath, 'utf-8');
        const lines = content.split('\n').filter(line => line.trim());
        const dataLines = lines.slice(2); // Skip header

        let initCount = 0;
        for (const line of dataLines) {
            const cleaned = line.trim().replace(/[^\x20-\x7E]/g, '');
            const parts = cleaned.split(',');

            if (parts.length >= 3) {
                const accountId = parseInt(parts[0]) || 0;
                const txType = parts[1].trim();
                const balance = parseInt(parts[2]) || 0;

                const tx = await bankingSystem.addTransaction(accountId, txType, balance);
                await tx.wait();
                initCount++;
                console.log(`  ✓ Initialized Account ${accountId}: ${txType}, Balance: ${balance}`);
            }
        }

        console.log(`\n✅ Initialized ${initCount} records on blockchain`);
    } else {
        console.log('No BANKDATA.TXT found, skipping initialization');
    }

    console.log('\n=================================================');
    console.log('Deployment complete! 🎉');
    console.log('=================================================');
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });
