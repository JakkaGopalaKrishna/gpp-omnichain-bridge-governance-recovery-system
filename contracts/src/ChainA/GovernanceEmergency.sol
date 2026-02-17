// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

interface IBridge { function pause() external; }

contract GovernanceEmergency {
    address public relayer;
    IBridge public bridge;

    constructor(address _bridge, address _relayer) {
        bridge = IBridge(_bridge);
        relayer = _relayer;
    }

    function executeEmergencyPause() external {
        require(msg.sender == relayer, "Only relayer");
        bridge.pause();
    }
}