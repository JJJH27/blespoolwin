// types.ts

import { ethers } from "ethers";

// Defines the structure for a winner record from the smart contract
export interface WinnerRecord {
  roundId: bigint;
  winner: string;
  reward: bigint;
  timestamp: bigint;
}

// Defines the structure for the current round's information
export interface RoundInfo {
  id: bigint;
  start: bigint; // Corrected: was startTime
  end: bigint;   // Corrected: was endTime
  pot: bigint;
  entries: bigint;
  uniquePlayers: bigint;
  finished: boolean;
  winner: string;
}

// Aggregates all static configuration data read from the contract
export interface ContractInfo {
  ticketPrice: bigint;
  roundDuration: bigint;
  ticketMultiplier: bigint;
  winnerSharePercent: bigint;
  tokenAddress: string;
  tokenSymbol: string;
  tokenDecimals: number;
}

// Aggregates user-specific data
export interface UserLotteryData {
    address: string;
    tokenBalance: bigint;
    pendingRewards: bigint;
    myWins: WinnerRecord[];
}

// Structure for toast notifications
export interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}