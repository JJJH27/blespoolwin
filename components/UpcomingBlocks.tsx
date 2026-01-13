import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { RoundInfo, ContractInfo } from '../types';

interface CurrentRoundPanelProps {
  roundInfo: RoundInfo;
  contractInfo: ContractInfo;
  buyTickets: (amount: number, tokenAddress: string) => void;
  endRound: () => void;
  userAddress: string | null;
}

export const CurrentRoundPanel: React.FC<CurrentRoundPanelProps> = ({ roundInfo, contractInfo, buyTickets, endRound, userAddress }) => {
  const [ticketAmount, setTicketAmount] = useState(1);
  const [timeLeft, setTimeLeft] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  const formatAmount = (amount: bigint) => {
    return ethers.formatUnits(amount, contractInfo.tokenDecimals);
  };
  
  const isRoundRunning = roundInfo.start > 0 && !roundInfo.finished;
  const canEndRound = isRoundRunning && timeLeft <= 0;

  useEffect(() => {
    if (isRoundRunning) {
      const endTime = Number(roundInfo.end);
      const updateTimer = () => {
        const now = Math.floor(Date.now() / 1000);
        setTimeLeft(Math.max(0, endTime - now));
      };
      updateTimer();
      const interval = setInterval(updateTimer, 1000);
      return () => clearInterval(interval);
    } else {
      setTimeLeft(0);
    }
  }, [roundInfo, isRoundRunning]);

  const handleBuy = async () => {
    if (!contractInfo || ticketAmount <= 0) return;
    setIsProcessing(true);
    try {
        await buyTickets(ticketAmount, contractInfo.tokenAddress);
    } finally {
        setIsProcessing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm p-4 md:p-6 rounded-lg shadow-2xl border border-slate-700 animate-fadeIn">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-2xl font-bold text-violet-400">Concurso Actual #{roundInfo.id.toString()}</h2>
        {isRoundRunning && <div className="text-xl font-bold text-green-400">{formatTime(timeLeft)}</div>}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-center">
        <div className="bg-slate-700/50 p-4 rounded-lg">
          <p className="text-sm text-slate-400">Pozo Acumulado</p>
          <p className="text-2xl font-bold">{formatAmount(roundInfo.pot)} {contractInfo.tokenSymbol}</p>
        </div>
        <div className="bg-slate-700/50 p-4 rounded-lg">
          <p className="text-sm text-slate-400">Jugadores Únicos</p>
          <p className="text-2xl font-bold">{roundInfo.uniquePlayers.toString()}</p>
        </div>
      </div>
      
       {!isRoundRunning && roundInfo.uniquePlayers < 2 && (
         <div className="text-center bg-slate-700 p-4 rounded-lg my-4">
           <p className="font-semibold text-yellow-400">Esperando jugadores...</p>
           <p className="text-sm text-slate-400">Se necesitan al menos 2 jugadores distintos para iniciar el temporizador.</p>
         </div>
       )}

      <div className="space-y-4">
        <div className="flex items-center space-x-4">
          <input
            type="number"
            value={ticketAmount}
            onChange={(e) => setTicketAmount(Math.max(1, parseInt(e.target.value) || 1))}
            min="1"
            className="w-full bg-slate-700 p-3 rounded-lg text-lg text-center font-bold"
            disabled={!userAddress || isProcessing}
          />
          <button
            onClick={handleBuy}
            className="w-full font-bold py-3 px-4 rounded-lg transition-colors text-white bg-violet-600 hover:bg-violet-700 disabled:bg-slate-600 disabled:cursor-not-allowed"
            disabled={!userAddress || isProcessing || ticketAmount <= 0}
          >
            {isProcessing ? 'Procesando...' : 'Comprar Tickets'}
          </button>
        </div>
        {canEndRound && (
           <button 
             onClick={endRound}
             className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
           >
             Finalizar Concurso y Sortear Ganador
           </button>
        )}
      </div>
    </div>
  );
};