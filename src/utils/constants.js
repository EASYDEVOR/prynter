export const ROBINHOOD_TESTNET = {
  chainId: 46630,
  chainIdHex: "0xB666",
  chainName: "Robinhood Chain Testnet",
  nativeCurrency: {
    name: "ETH",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: ["https://rpc.testnet.chain.robinhood.com"],
  blockExplorerUrls: ["https://explorer.testnet.chain.robinhood.com"],
};

// Replace with your deployed TokenFactory address after deployment
export const TOKEN_FACTORY_ADDRESS = process.env.NEXT_PUBLIC_FACTORY_ADDRESS || "0x0000000000000000000000000000000000000000";

export const EXPLORER_URL = "https://explorer.testnet.chain.robinhood.com";
