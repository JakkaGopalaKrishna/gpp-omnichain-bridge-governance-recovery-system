// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";
import "../src/ChainA/VaultToken.sol";
import "../src/ChainA/BridgeLock.sol";
import "../src/ChainB/WrappedVaultToken.sol";
import "../src/ChainB/BridgeMint.sol";

contract DeployBridge is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address relayerAddress = vm.addr(deployerPrivateKey);

        // --- DEPLOY TO CHAIN A (Settlement) ---
        vm.createSelectFork(vm.envString("CHAIN_A_RPC_URL"));
        vm.startBroadcast(deployerPrivateKey);
        
        VaultToken tokenA = new VaultToken();
        BridgeLock bridgeA = new BridgeLock(address(tokenA), relayerAddress);
        
        vm.stopBroadcast();

        // --- DEPLOY TO CHAIN B (Execution) ---
        vm.createSelectFork(vm.envString("CHAIN_B_RPC_URL"));
        vm.startBroadcast(deployerPrivateKey);
        
        WrappedVaultToken wTokenB = new WrappedVaultToken();
        BridgeMint bridgeB = new BridgeMint(address(wTokenB), relayerAddress);
        
        // Transfer ownership of wTokenB to the Bridge contract so it can mint
        wTokenB.transferOwnership(address(bridgeB));
        
        vm.stopBroadcast();

        console.log("Chain A - Token:", address(tokenA));
        console.log("Chain A - Bridge:", address(bridgeA));
        console.log("Chain B - Bridge:", address(bridgeB));
    }
}