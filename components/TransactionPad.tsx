import React from 'react';
import { ethers } from 'ethers';
import { UserLotteryData, ContractInfo } from '../types';
import { TrophyIcon, WalletIcon } from './icons';

interface PlayerPanelProps {
  userLotteryData: UserLotteryData | null;
  contractInfo: ContractInfo | null;
  withdrawReward: () => void;
}

export const PlayerPanel: React.FC<PlayerPanelProps> = ({ userLotteryData, contractInfo, withdrawReward }) => {

  const formatAmount = (amount: bigint, decimals: number) => {
    return ethers.formatUnits(amount, decimals);
  };
  
  const hasPendingRewards = userLotteryData && userLotteryData.pendingRewards > 0;

  return (
    <div className="bg-slate-800 p-4 md:p-6 rounded-lg shadow-lg animate-fadeIn">
      <h2 className="text-xl font-bold mb-4 text-violet-400">Mi Panel</h2>
      
      {!userLotteryData ? (
        <p className="text-slate-400">Conecta tu billetera para ver tu información.</p>
      ) : (
        <div className="space-y-4">
          <div>
            <h3 className="font-semibold text-slate-300">Mis Fondos</h3>
            <div className="bg-slate-700/50 p-3 rounded-md mt-2 space-y-2 text-sm">
                <p>
                    <span className="font-medium text-slate-400">Saldo:</span> 
                    <span className="font-bold ml-2">
                        {contractInfo ? formatAmount(userLotteryData.tokenBalance, contractInfo.tokenDecimals) : '0.0'} {contractInfo?.tokenSymbol}
                    </span>
                </p>
                 <p>
                    <span className="font-medium text-slate-400">Premios Pendientes:</span> 
                    <span className={`font-bold ml-2 ${hasPendingRewards ? 'text-green-400' : ''}`}>
                        {contractInfo ? formatAmount(userLotteryData.pendingRewards, contractInfo.tokenDecimals) : '0.0'} {contractInfo?.tokenSymbol}
                    </span>
                </p>
            </div>
            {hasPendingRewards && (
                <button 
                    onClick={withdrawReward}
                    className="mt-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
                >
                    Retirar Premio
                </button>
            )}
          </div>
          
          <div>
            <h3 className="font-semibold text-slate-300 flex items-center"><TrophyIcon/> <span className="ml-2">Mis Victorias</span></h3>
             <div className="mt-2 space-y-2 max-h-48 overflow-y-auto pr-2">
              {userLotteryData.myWins.length === 0 ? (
                <p className="text-slate-400 text-sm">Aún no has ganado ningún concurso.</p>
              ) : (
                userLotteryData.myWins.map((win, index) => (
                  <div key={index} className="bg-slate-700/50 p-3 rounded-md text-xs">
                    <p className="font-bold">Concurso #{win.roundId.toString()}</p>
                    <p>
                        <span className="text-slate-400">Premio:</span> 
                        <span className="font-semibold text-green-400 ml-1">
                            {contractInfo ? formatAmount(win.reward, contractInfo.tokenDecimals) : '...'} {contractInfo?.tokenSymbol}
                        </span>
                    </p>
                    <p className="text-slate-400 text-xs mt-1">{new Date(Number(win.timestamp) * 1000).toLocaleString()}</p>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};