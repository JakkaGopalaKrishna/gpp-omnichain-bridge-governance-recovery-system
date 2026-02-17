const { ethers } = require("ethers");
require('dotenv').config();

async function runFailureTest() {
    const providerA = new ethers.JsonRpcProvider("http://localhost:8545");
    const providerB = new ethers.JsonRpcProvider("http://localhost:9545");
    const wallet = new ethers.Wallet(process.env.DEPLOYER_PRIVATE_KEY, providerA);

    const bridgeLock = new ethers.Contract(process.env.BRIDGE_LOCK_ADDR, ["function lock(uint256) external", "function lockNonce() public view returns (uint256)"], wallet);
    const wToken = new ethers.Contract(process.env.W_TOKEN_ADDR, ["function balanceOf(address) view returns (uint256)"], providerB);

    console.log("🛠️ Starting Failure Simulation...");

    // 1. Get initial balance
    const initialBal = await wToken.balanceOf(wallet.address);
    console.log(`Initial Wrapped Balance: ${ethers.formatEther(initialBal)}`);

    console.log("🛑 STEP 1: Manually stop the relayer now (docker-compose stop relayer)");
    console.log("Waiting 10 seconds for you to stop the container...");
    await new Promise(r => setTimeout(r, 10000));

    // 2. Perform lock while relayer is DOWN
    console.log("🛰️ Sending Lock transaction while Relayer is OFFLINE...");
    const tx = await bridgeLock.lock(ethers.parseEther("10"));
    await tx.wait();
    console.log("Transaction confirmed on Chain A. No minting should happen yet.");

    console.log("🚀 STEP 2: Restart the relayer now (docker-compose start relayer)");
    console.log("Waiting for Relayer to recover and process missed events...");
    
    // 3. Poll for balance change on Chain B
    for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 5000));
        const currentBal = await wToken.balanceOf(wallet.address);
        if (currentBal > initialBal) {
            console.log(`✅ RECOVERY SUCCESSFUL! New Balance: ${ethers.formatEther(currentBal)}`);
            return;
        }
        console.log("Polling for recovery...");
    }

    console.log("❌ Recovery failed or timed out.");
}

runFailureTest();