// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Burnable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PrynterERC721 is ERC721, ERC721Burnable, Ownable {
    uint256 private _nextTokenId;
    string private _baseTokenURI;
    uint256 public maxSupply;

    constructor(
        string memory name,
        string memory symbol,
        string memory baseURI,
        uint256 maxSupply_,
        address owner
    ) ERC721(name, symbol) Ownable(owner) {
        _baseTokenURI = baseURI;
        maxSupply = maxSupply_;
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    function mint(address to) external onlyOwner returns (uint256) {
        require(maxSupply == 0 || _nextTokenId < maxSupply, "Max supply reached");
        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);
        return tokenId;
    }

    function totalMinted() external view returns (uint256) {
        return _nextTokenId;
    }
}

contract PrynterERC721Factory {
    struct NFTInfo {
        address tokenAddress;
        string name;
        string symbol;
        address creator;
        uint256 createdAt;
        string tokenType;
    }

    NFTInfo[] public allNFTs;
    mapping(address => NFTInfo[]) public nftsByCreator;

    event ERC721TokenCreated(
        address indexed tokenAddress,
        string name,
        string symbol,
        address indexed creator,
        uint256 maxSupply
    );

    function createERC721Token(
        string memory name,
        string memory symbol,
        string memory baseURI,
        uint256 maxSupply
    ) external returns (address) {
        PrynterERC721 nft = new PrynterERC721(
            name,
            symbol,
            baseURI,
            maxSupply,
            msg.sender
        );

        NFTInfo memory info = NFTInfo({
            tokenAddress: address(nft),
            name: name,
            symbol: symbol,
            creator: msg.sender,
            createdAt: block.timestamp,
            tokenType: "ERC721"
        });

        allNFTs.push(info);
        nftsByCreator[msg.sender].push(info);

        emit ERC721TokenCreated(address(nft), name, symbol, msg.sender, maxSupply);
        return address(nft);
    }

    function getNFTsByCreator(address creator) external view returns (NFTInfo[] memory) {
        return nftsByCreator[creator];
    }

    function getAllNFTs() external view returns (NFTInfo[] memory) {
        return allNFTs;
    }
}
