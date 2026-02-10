// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title BankingSystem
 * @dev Smart contract for storing immutable banking transaction records
 */
contract BankingSystem {
    
    // Structure for banking transaction record
    struct Transaction {
        uint256 accountId;
        string txType;  // Transaction type: C=Create, D=Deposit, W=Withdraw, T=Transfer
        uint256 balance;
        uint256 timestamp;
    }
    
    // Owner of the contract
    address public owner;
    
    // Mapping from account ID to array of transactions
    mapping(uint256 => Transaction[]) private accountTransactions;
    
    // Array to store all transactions
    Transaction[] private allTransactions;
    
    // Events
    event TransactionAdded(
        uint256 indexed accountId,
        string txType,
        uint256 balance,
        uint256 timestamp
    );
    
    // Modifier to restrict access to owner only
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    // Constructor
    constructor() {
        owner = msg.sender;
    }
    
    /**
     * @dev Add a new transaction record to the blockchain
     * @param _accountId Account number (0-4)
     * @param _txType Transaction type (C, D, W, T, N)
     * @param _balance Current balance after transaction
     */
    function addTransaction(
        uint256 _accountId,
        string memory _txType,
        uint256 _balance
    ) public onlyOwner {
        require(_accountId <= 4, "Invalid account ID");
        
        Transaction memory newTx = Transaction({
            accountId: _accountId,
            txType: _txType,
            balance: _balance,
            timestamp: block.timestamp
        });
        
        accountTransactions[_accountId].push(newTx);
        allTransactions.push(newTx);
        
        emit TransactionAdded(_accountId, _txType, _balance, block.timestamp);
    }
    
    /**
     * @dev Get all transactions for a specific account
     * @param _accountId Account number to query
     * @return Array of transactions for the account
     */
    function getAccountTransactions(uint256 _accountId) 
        public 
        view 
        returns (Transaction[] memory) 
    {
        return accountTransactions[_accountId];
    }
    
    /**
     * @dev Get all transactions across all accounts
     * @return Array of all transactions
     */
    function getAllTransactions() public view returns (Transaction[] memory) {
        return allTransactions;
    }
    
    /**
     * @dev Get total number of transactions
     * @return Total transaction count
     */
    function getTotalTransactionCount() public view returns (uint256) {
        return allTransactions.length;
    }
    
    /**
     * @dev Get transaction count for a specific account
     * @param _accountId Account number to query
     * @return Transaction count for the account
     */
    function getAccountTransactionCount(uint256 _accountId) 
        public 
        view 
        returns (uint256) 
    {
        return accountTransactions[_accountId].length;
    }
}
