// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./WrappedVaultToken.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";

contract BridgeMint is AccessControl {
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");
    WrappedVaultToken public immutable wrappedToken;
    mapping(uint256 => bool) public processedNonces;
    uint256 public burnNonce;

    event Burned(address indexed user, uint256 amount, uint256 nonce);

    constructor(address _wrappedToken, address _relayer) {
        wrappedToken = WrappedVaultToken(_wrappedToken);
        _grantRole(RELAYER_ROLE, _relayer);
    }

    function mintWrapped(address user, uint256 amount, uint256 nonce) external onlyRole(RELAYER_ROLE) {
        require(!processedNonces[nonce], "Nonce already used");
        processedNonces[nonce] = true;
        wrappedToken.mint(user, amount);
    }

    function burn(uint256 amount) external {
        wrappedToken.burn(msg.sender, amount);
        emit Burned(msg.sender, amount, burnNonce);
        burnNonce++;
    }
}