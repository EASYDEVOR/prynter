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

contract PrynterERC20Factory {
    struct TokenInfo {
        address tokenAddress;
        string name;
        string symbol;
        address creator;
        uint256 createdAt;
        string tokenType;
    }

    TokenInfo[] public allTokens;
    mapping(address => TokenInfo[]) public tokensByCreator;

    event ERC20TokenCreated(
        address indexed tokenAddress,
        string name,
        string symbol,
        address indexed creator,
        uint256 initialSupply
    );

    function createERC20Token(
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
            creator: msg.sender,
            createdAt: block.timestamp,
            tokenType: "ERC20"
        });

        allTokens.push(info);
        tokensByCreator[msg.sender].push(info);

        emit ERC20TokenCreated(address(token), name, symbol, msg.sender, initialSupply);
        return address(token);
    }

    function getTokensByCreator(address creator) external view returns (TokenInfo[] memory) {
        return tokensByCreator[creator];
    }

    function getAllTokens() external view returns (TokenInfo[] memory) {
        return allTokens;
    }

    function getTotalTokens() external view returns (uint256) {
        return allTokens.length;
    }
}
