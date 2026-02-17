require('dotenv').config();
const { startRelayer } = require('./processor');

/**
 * Configuration & Contract ABIs
 * These ABIs must match your Solidity event and function signatures exactly.
 */
const config = {
    // Environment
    rpcA: process.env.CHAIN_A_RPC_URL,
    rpcB: process.env.CHAIN_B_RPC_URL,
    privateKey: process.env.DEPLOYER_PRIVATE_KEY,
    confirmationDepth: parseInt(process.env.CONFIRMATION_DEPTH) || 3,
    
    // Contract Addresses (updated after deployment)
    bridgeLockAddress: process.env.BRIDGE_LOCK_ADDR,
    bridgeMintAddress: process.env.BRIDGE_MINT_ADDR,
    govVotingAddress: process.env.GOV_VOTING_ADDR,

    // Chain A BridgeLock ABI
    bridgeLockABI: [
        "event Locked(address indexed user, uint256 amount, uint256 nonce)",
        "function unlock(address user, uint256 amount, uint256 nonce) external",
        "function pause() external"
    ],

    // Chain B BridgeMint ABI
    bridgeMintABI: [
        "event Burned(address indexed user, uint256 amount, uint256 nonce)",
        "function mintWrapped(address user, uint256 amount, uint256 nonce) external"
    ],

    // Chain B Governance ABI
    govVotingABI: [
        "event ProposalPassed(uint256 proposalId, bytes data)"
    ]
};

// Start the service
startRelayer(config).catch((err) => {
    console.error("Fatal Relayer Startup Error:", err);
    process.exit(1);
});