# 🌉 Local Omnichain Asset Bridge

A professional-grade, two-chain asset bridge simulation featuring a
fault-tolerant Node.js relayer, SQLite state persistence, and
cross-chain governance recovery.

------------------------------------------------------------------------

# 📂 Complete Project Structure

    omnichain-bridge/
    ├── contracts/                  # Foundry/Hardhat Smart Contract Environment
    │   ├── lib/                    # External libraries (OpenZeppelin)
    │   ├── script/                 # Deployment & Setup Scripts
    │   │   └── DeployBridge.s.sol  # Multi-chain deployment logic
    │   ├── src/                    # Solidity Source Code
    │   │   ├── ChainA/             # Settlement Chain Contracts
    │   │   │   ├── VaultToken.sol
    │   │   │   ├── BridgeLock.sol
    │   │   │   └── GovernanceEmergency.sol
    │   │   └── ChainB/             # Execution Chain Contracts
    │   │       ├── WrappedVaultToken.sol
    │   │       ├── BridgeMint.sol
    │   │       └── GovernanceVoting.sol
    │   └── foundry.toml            # Foundry configuration (RPCs, Remappings)
    ├── relayer/                    # Node.js Off-chain Service
    │   ├── data/                   # Persistent storage (Mounted via Docker)
    │   │   └── .gitkeep            # Ensures folder exists in Git
    │   ├── src/                    # Relayer Logic
    │   │   ├── index.js            # Entry point & ABIs
    │   │   ├── processor.js        # Event listening & TX execution
    │   │   └── db.js               # SQLite persistence logic
    │   ├── Dockerfile              # Containerization instructions
    │   └── package.json            # Node.js dependencies
    ├── tests/                      # Integration & Failure Tests
    │   ├── bridge.test.js          # End-to-End Lock/Mint flow
    │   └── failure_sim.js          # Crash recovery simulation
    ├── .env                        # Active environment variables (gitignored)
    ├── .env.example                # Template for environment variables
    ├── architecture.md             # System design documentation
    ├── docker-compose.yml          # Orchestration for Chains A, B, and Relayer
    └── README.md                   # Setup and usage instructions

------------------------------------------------------------------------

## 🏗 System Architecture

This bridge operates on a **Lock-and-Mint** model:

-   **Chain A (Settlement):** Users lock `VaultToken` in the
    `BridgeLock` contract.
-   **Relayer:** Monitors Chain A for events, waits for 3 confirmations,
    and records the event in SQLite.
-   **Chain B (Execution):** Relayer calls `BridgeMint` to provide the
    user with `WrappedVaultToken`.

------------------------------------------------------------------------

## 🚀 Quick Start

### 1. Launch Infrastructure

Ensure Docker is running, then start the local blockchains and the
relayer container:

``` bash
docker-compose up -d
```

### 2. Deploy Smart Contracts

From the `contracts` directory, use Foundry to deploy to both local
chains:

``` bash
cd contracts
forge install openzeppelin/openzeppelin-contracts
forge script script/DeployBridge.s.sol --broadcast
```

*Update your `.env` file with the addresses printed in the terminal.*

### 3. Run Failure Simulation

To prove the relayer can recover from a crash:

``` bash
node tests/failure_sim.js
```

------------------------------------------------------------------------

## 🛡 Security & Reliability

-   **Replay Protection:** Nonce tracking in both Smart Contracts and
    SQLite prevents double-spending.
-   **Confirmation Depth:** The relayer waits for 3 blocks to ensure
    transaction finality.
-   **Persistence:** Relayer state is saved to a Docker volume,
    surviving restarts.
-   **Governance:** An emergency "Kill Switch" allows Chain B to pause
    Chain A operations.

------------------------------------------------------------------------

# 📘 Omnichain Bridge Design Document

## 1. Component Overview

-   **Chain A (Settlement):** The source of truth where the original
    `VaultToken` (ERC20) is held.
-   **Chain B (Execution):** The secondary chain where
    `WrappedVaultToken` is minted as a 1:1 representation.
-   **Relayer:** A Node.js middleware that acts as the trusted messenger
    between isolated networks.

------------------------------------------------------------------------

## 2. State Invariants

    VaultToken.balanceOf(BridgeLock) == WrappedVaultToken.totalSupply()

------------------------------------------------------------------------

## 3. Message Relaying Logic

1.  **Event Detection:** Relayer polls `eth_getLogs` for `Locked` or
    `Burned` events.
2.  **Finality Check:** Events are only processed if the block height is
    `current_height - CONFIRMATION_DEPTH`.
3.  **Idempotency:**
    -   Before executing a transaction, the relayer checks its local
        SQLite database for the unique event nonce.
    -   The Smart Contract checks its internal `processedNonces`
        mapping.
4.  **Execution:** The relayer signs and submits a transaction to the
    target chain.
5.  **Confirmation:** Once the transaction receipt is received, the
    nonce is marked as "completed" in the database.

------------------------------------------------------------------------

## 4. Governance Recovery

The `GovernanceVoting` contract on Chain B allows users to trigger a
`ProposalPassed` event.\
The relayer intercepts this specific event to call `pause()` on the
`BridgeLock` contract on Chain A, effectively freezing the bridge during
an exploit or emergency.

------------------------------------------------------------------------

# ✅ Project Ready

You now have the full directory structure, the smart contracts, the
relayer logic, the docker configuration, and the documentation.