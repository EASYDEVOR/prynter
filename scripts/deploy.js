const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();
  console.log("Deploying Prynter contracts with:", deployer.address);
  console.log("Balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH");

  // Deploy ERC20 Factory
  console.log("\n📦 Deploying PrynterERC20Factory...");
  const ERC20Factory = await ethers.getContractFactory("PrynterERC20Factory");
  const erc20Factory = await ERC20Factory.deploy();
  await erc20Factory.waitForDeployment();
  const erc20Address = await erc20Factory.getAddress();
  console.log("✅ PrynterERC20Factory deployed to:", erc20Address);

  // Deploy ERC721 Factory
  console.log("\n📦 Deploying PrynterERC721Factory...");
  const ERC721Factory = await ethers.getContractFactory("PrynterERC721Factory");
  const erc721Factory = await ERC721Factory.deploy();
  await erc721Factory.waitForDeployment();
  const erc721Address = await erc721Factory.getAddress();
  console.log("✅ PrynterERC721Factory deployed to:", erc721Address);

  // Save addresses
  const addresses = {
    network: "Robinhood Chain Testnet",
    chainId: 46630,
    erc20Factory: erc20Address,
    erc721Factory: erc721Address,
    deployedAt: new Date().toISOString(),
    deployer: deployer.address,
  };

  const outputPath = path.join(__dirname, "../frontend/src/utils/contractAddresses.json");
  fs.writeFileSync(outputPath, JSON.stringify(addresses, null, 2));
  console.log("\n📄 Addresses saved to frontend/src/utils/contractAddresses.json");
  console.log("\n🎉 Prynter deployment complete!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("ERC20 Factory:", erc20Address);
  console.log("ERC721 Factory:", erc721Address);
  console.log("Explorer: https://explorer.testnet.chain.robinhood.com");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
