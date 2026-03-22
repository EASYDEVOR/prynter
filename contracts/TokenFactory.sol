// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PrynterERC20 is ERC20, ERC20Burnable, Ownable {
    uint8 private _decimals;

    constructor(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 initialSupply,
        address owner
    ) ERC20(name, symbol) Ownable(owner) {
        _decimals = decimals_;
        if (initialSupply > 0) {
            _mint(owner, initialSupply * (10 ** decimals_));
        }
    }

    function decimals() public view override returns (uint8) {
        return _decimals;
    }

    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}

contract TokenFactory {
    struct TokenInfo {
        address tokenAddress;
        string name;
        string symbol;
        string tokenType; // "ERC20" or "ERC721"
        address creator;
        uint256 createdAt;
    }

    TokenInfo[] public allTokens;
    mapping(address => TokenInfo[]) public userTokens;

    event TokenCreated(
        address indexed tokenAddress,
        string name,
        string symbol,
        string tokenType,
        address indexed creator
    );

    function createERC20(
        string memory name,
        string memory symbol,
        uint8 decimals_,
        uint256 initialSupply
    ) external returns (address) {
        PrynterERC20 token = new PrynterERC20(
            name,
            symbol,
            decimals_,
            initialSupply,
            msg.sender
        );

        TokenInfo memory info = TokenInfo({
            tokenAddress: address(token),
            name: name,
            symbol: symbol,
            tokenType: "ERC20",
            creator: msg.sender,
            createdAt: block.timestamp
        });

        allTokens.push(info);
        userTokens[msg.sender].push(info);

        emit TokenCreated(address(token), name, symbol, "ERC20", msg.sender);
        return address(token);
    }

    function getUserTokens(address user) external view returns (TokenInfo[] memory) {
        return userTokens[user];
    }

    function getAllTokens() external view returns (TokenInfo[] memory) {
        return allTokens;
    }

    function getTotalTokens() external view returns (uint256) {
        return allTokens.length;
    }
}
