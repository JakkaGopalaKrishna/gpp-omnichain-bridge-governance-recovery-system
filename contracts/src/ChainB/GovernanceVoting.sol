// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract GovernanceVoting {
    IERC20 public votingToken;
    uint256 public proposalCount;
    uint256 public constant VOTE_THRESHOLD = 1000 * 10**18; // Example threshold

    event ProposalPassed(uint256 proposalId, bytes data);

    constructor(address _token) {
        votingToken = IERC20(_token);
    }

    // Simple function to simulate a passed emergency vote
    function voteToPauseBridge() external {
        require(votingToken.balanceOf(msg.sender) >= VOTE_THRESHOLD, "Not enough voting power");
        
        proposalCount++;
        // Data payload to call "pause()"
        bytes memory data = abi.encodeWithSignature("pause()");
        emit ProposalPassed(proposalCount, data);
    }
}