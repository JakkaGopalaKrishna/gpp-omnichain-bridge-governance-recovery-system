const { ethers } = require("ethers");
const db = require("./db");

/**
 * Main Relayer Logic
 * Monitors Chain A for Locks -> Mints on Chain B
 * Monitors Chain B for Burns -> Unlocks on Chain A
 * Monitors Chain B for Governance -> Pauses Chain A
 */
async function startRelayer(config) {
    // 1. Setup Providers and Wallets
    const providerA = new ethers.JsonRpcProvider(config.rpcA);
    const providerB = new ethers.JsonRpcProvider(config.rpcB);

    const walletA = new ethers.Wallet(config.privateKey, providerA);
    const walletB = new ethers.Wallet(config.privateKey, providerB);

    // 2. Initialize Contract Instances
    const bridgeLock = new ethers.Contract(config.bridgeLockAddress, config.bridgeLockABI, walletA);
    const bridgeMint = new ethers.Contract(config.bridgeMintAddress, config.bridgeMintABI, walletB);
    const govVoting = new ethers.Contract(config.govVotingAddress, config.govVotingABI, providerB);

    console.log("🚀 Relayer service initialized...");
    console.log(`Monitoring Chain A: ${config.bridgeLockAddress}`);
    console.log(`Monitoring Chain B: ${config.bridgeMintAddress}`);

    // Track the last processed block to avoid missing events on restart
    let lastProcessedBlockA = await providerA.getBlockNumber();
    let lastProcessedBlockB = await providerB.getBlockNumber();

    // MAIN RELAYER LOOP
    setInterval(async () => {
        try {
            // --- CHAIN A -> CHAIN B (Lock & Mint) ---
            const currentBlockA = await providerA.getBlockNumber();
            const safeBlockA = currentBlockA - config.confirmationDepth;

            if (safeBlockA > lastProcessedBlockA) {
                const lockEvents = await bridgeLock.queryFilter(
                    bridgeLock.filters.Locked(), 
                    lastProcessedBlockA + 1, 
                    safeBlockA
                );

                for (const event of lockEvents) {
                    const { user, amount, nonce } = event.args;
                    const nonceKey = `lock-${nonce.toString()}`;

                    if (await db.isNonceProcessed(nonceKey)) continue;

                    console.log(`[Chain A -> B] Detected Lock: ${nonceKey}`);
                    try {
                        const tx = await bridgeMint.mintWrapped(user, amount, nonce);
                        await tx.wait();
                        await db.markNonceProcessed(nonceKey, 1111, tx.hash);
                        console.log(`✅ Minted on Chain B: ${tx.hash}`);
                    } catch (e) {
                        console.error(`❌ Mint failed for ${nonceKey}:`, e.message);
                    }
                }
                lastProcessedBlockA = safeBlockA;
            }

            // --- CHAIN B -> CHAIN A (Burn & Unlock) ---
            const currentBlockB = await providerB.getBlockNumber();
            const safeBlockB = currentBlockB - config.confirmationDepth;

            if (safeBlockB > lastProcessedBlockB) {
                // Check for Burn Events
                const burnEvents = await bridgeMint.queryFilter(
                    bridgeMint.filters.Burned(), 
                    lastProcessedBlockB + 1, 
                    safeBlockB
                );

                for (const event of burnEvents) {
                    const { user, amount, nonce } = event.args;
                    const nonceKey = `burn-${nonce.toString()}`;

                    if (await db.isNonceProcessed(nonceKey)) continue;

                    console.log(`[Chain B -> A] Detected Burn: ${nonceKey}`);
                    try {
                        const tx = await bridgeLock.unlock(user, amount, nonce);
                        await tx.wait();
                        await db.markNonceProcessed(nonceKey, 2222, tx.hash);
                        console.log(`✅ Unlocked on Chain A: ${tx.hash}`);
                    } catch (e) {
                        console.error(`❌ Unlock failed for ${nonceKey}:`, e.message);
                    }
                }

                // Check for Governance Proposals
                const govEvents = await govVoting.queryFilter(
                    govVoting.filters.ProposalPassed(),
                    lastProcessedBlockB + 1,
                    safeBlockB
                );

                for (const event of govEvents) {
                    const { proposalId } = event.args;
                    const govKey = `gov-${proposalId.toString()}`;

                    if (await db.isNonceProcessed(govKey)) continue;

                    console.log(`🚨 [Gov] Emergency Proposal ${proposalId} passed!`);
                    try {
                        const tx = await bridgeLock.pause();
                        await tx.wait();
                        await db.markNonceProcessed(govKey, 2222, tx.hash);
                        console.log(`🛑 Bridge paused on Chain A: ${tx.hash}`);
                    } catch (e) {
                        console.error(`❌ Governance execution failed:`, e.message);
                    }
                }

                lastProcessedBlockB = safeBlockB;
            }

        } catch (error) {
            console.error("Critical Relayer Error:", error.message);
        }
    }, 10000); // Check every 10 seconds
}

module.exports = { startRelayer };