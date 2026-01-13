
// constants.ts

// A minimal ERC20 ABI for the functions used in the DApp
// This covers symbol, decimals, balanceOf, allowance, and approve.
export const ERC20_ABI = [
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function balanceOf(address account) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transfer(address to, uint amount) returns (bool)",
];

// A reconstructed Lottery Contract ABI based on function calls and events in App.tsx.
// For a production app, this should be the complete ABI from your compiled smart contract.
export const LOTTERY_ABI = [
    // --- View Functions & State ---
    "function currentRoundId() view returns (uint256)",
    "function ticketPrice() view returns (uint256)",
    "function roundDuration() view returns (uint256)",
    "function ticketMultiplier() view returns (uint256)",
    "function winnerSharePercent() view returns (uint256)",
    "function ticketToken() view returns (address)",
    "function owner() view returns (address)",
    "function pendingRewards(address player) view returns (uint256)",

    // --- Structs (for decoding return values) ---
    // These must match the struct definitions in the smart contract.
    "function getWinnersHistory() view returns (tuple(uint256 roundId, address winner, uint256 reward, uint256 timestamp)[] memory)",
    "function getRoundInfo(uint256 roundId) view returns (tuple(uint256 id, uint256 start, uint256 end, uint256 pot, uint256 entries, uint256 uniquePlayers, bool finished, address winner) memory)",
    "function getMyWins() view returns (tuple(uint256 roundId, address winner, uint256 reward, uint256 timestamp)[] memory)",

    // --- State-Changing Functions ---
    "function buyTickets(uint256 amount)",
    "function endRound()",
    "function withdrawReward()",

    // --- Admin Functions ---
    "function changeToken(address newToken)",
    "function setTicketPrice(uint256 price)",
    "function setRoundDuration(uint256 duration)",
    "function setTicketMultiplier(uint256 multiplier)",
    "function setWinnerSharePercent(uint256 share)",
    "function withdrawTokens(address token, uint256 amount)",
    "function transferOwnership(address newOwner)",

    // --- Events ---
    "event RoundEnded(uint256 indexed roundId, address winner, uint256 reward, uint256 adminReward, uint256 pot)",
    "event TicketPurchased(address indexed player, uint256 indexed roundId, uint256 amount, uint256 newPot, uint256 uniquePlayers)"
];


// IMPORTANT: Replace with your actual deployed contract address.
export const LOTTERY_CONTRACT_ADDRESS = "0x9c711878A3301695b799d6dAfFB6cC2e96d1B1B1";

// Configuration for the Tuxa network.
export const TUXA_NETWORK = {
  id: "1313161955",
  name: "TuxaChain",
  rpcUrls: ["https://0x4e4542e3.rpc.aurora-cloud.dev"],
  nativeCurrency: {
    name: "WNEAR",
    symbol: "WNEAR",
    decimals: 18,
  },
  blockExplorerUrls: ["https://0x4e4542e3.explorer.aurora-cloud.dev/"],
};

// Default token decimals, used as a fallback if fetching from the contract fails.
export const TOKEN_DECIMALS = 18;
