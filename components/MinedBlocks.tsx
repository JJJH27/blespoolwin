import React, { useState } from 'react';
import { ethers, BrowserProvider, Contract } from 'ethers';
import { WinnerRecord, ContractInfo } from '../types';
import { TrophyIcon } from './icons';
import { LOTTERY_CONTRACT_ADDRESS, ERC20_ABI } from '../constants';


interface AdminAndHistoryPanelProps {
  isOwner: boolean;
  winnersHistory: WinnerRecord[];
  contractInfo: ContractInfo | null;
  provider: BrowserProvider | null; // Added provider for read-only calls
  adminFunctions: {
    changeToken: (newToken: string) => void;
    setTicketPrice: (price: bigint) => void;
    setRoundDuration: (duration: number) => void;
    setTicketMultiplier: (multiplier: number) => void;
    setWinnerShare: (share: number) => void;
    withdrawTokens: (token: string, amount: bigint) => void;
    transferOwnership: (newOwner: string) => void;
  };
}

const HistoryPanel: React.FC<{ winnersHistory: WinnerRecord[], contractInfo: ContractInfo | null }> = ({ winnersHistory, contractInfo }) => {
    const formatAmount = (amount: bigint, decimals: number) => {
        return ethers.formatUnits(amount, decimals);
    };

    return (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {winnersHistory.length === 0 ? (
                <p className="text-slate-400 text-sm">Aún no hay concursos finalizados.</p>
            ) : (
                [...winnersHistory].reverse().map((win, index) => (
                    <div key={index} className="bg-slate-700/50 p-3 rounded-md text-sm">
                        <p className="font-bold text-violet-400">Concurso #{win.roundId.toString()}</p>
                        <p className="text-xs truncate"><span className="text-slate-400">Ganador:</span> {win.winner}</p>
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
    );
};


export const AdminAndHistoryPanel: React.FC<AdminAndHistoryPanelProps> = ({ isOwner, winnersHistory, contractInfo, provider, adminFunctions }) => {
  const [activeTab, setActiveTab] = useState('history');
  
  // Admin form states
  const [newTicketPrice, setNewTicketPrice] = useState('');
  const [newRoundDuration, setNewRoundDuration] = useState('');
  const [newTicketMultiplier, setNewTicketMultiplier] = useState('');
  const [newWinnerShare, setNewWinnerShare] = useState('');
  const [newTokenAddress, setNewTokenAddress] = useState('');
  const [withdrawTokenAddress, setWithdrawTokenAddress] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [newOwnerAddress, setNewOwnerAddress] = useState('');

  // State for balance check
  const [checkedBalance, setCheckedBalance] = useState<string | null>(null);
  const [checkedDecimals, setCheckedDecimals] = useState<number | null>(null);
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  const handleCheckBalance = async () => {
    if (!provider || !ethers.isAddress(withdrawTokenAddress)) {
        setBalanceError("Por favor, introduce una dirección de token válida.");
        return;
    }
    setIsCheckingBalance(true);
    setCheckedBalance(null);
    setCheckedDecimals(null);
    setBalanceError(null);
    try {
        const tokenContract = new Contract(withdrawTokenAddress, ERC20_ABI, provider);
        const balance = await tokenContract.balanceOf(LOTTERY_CONTRACT_ADDRESS);
        const decimals = await tokenContract.decimals();
        const symbol = await tokenContract.symbol();
        setCheckedBalance(`${ethers.formatUnits(balance, decimals)} ${symbol}`);
        setCheckedDecimals(Number(decimals));
    } catch (e) {
        console.error("Failed to check balance:", e);
        setBalanceError("No se pudo verificar el saldo. ¿Es un token ERC20 válido?");
    } finally {
        setIsCheckingBalance(false);
    }
  };


  const renderAdminPanel = () => {
    if (!contractInfo) return <p>Cargando configuración...</p>;

    const handleSetPrice = (e: React.FormEvent) => {
        e.preventDefault();
        adminFunctions.setTicketPrice(ethers.parseUnits(newTicketPrice, contractInfo.tokenDecimals));
    }
    const handleSetDuration = (e: React.FormEvent) => {
        e.preventDefault();
        adminFunctions.setRoundDuration(Number(newRoundDuration));
    }
    const handleSetMultiplier = (e: React.FormEvent) => {
        e.preventDefault();
        adminFunctions.setTicketMultiplier(Number(newTicketMultiplier));
    }
    const handleSetShare = (e: React.FormEvent) => {
        e.preventDefault();
        adminFunctions.setWinnerShare(Number(newWinnerShare));
    }
    const handleChangeToken = (e: React.FormEvent) => {
        e.preventDefault();
        adminFunctions.changeToken(newTokenAddress);
    }
     const handleWithdraw = (e: React.FormEvent) => {
        e.preventDefault();
        if (checkedDecimals === null) {
            alert("Por favor, verifica el saldo del token primero para obtener sus decimales.");
            return;
        }
        adminFunctions.withdrawTokens(withdrawTokenAddress, ethers.parseUnits(withdrawAmount, checkedDecimals));
    }
    const handleTransferOwnership = (e: React.FormEvent) => {
        e.preventDefault();
        adminFunctions.transferOwnership(newOwnerAddress);
    }

    return (
       <div className="space-y-4">
        {activeTab === 'config' && (
            <div className="space-y-4 text-sm">
                <form onSubmit={handleSetPrice} className="space-y-1">
                    <label>Precio del Ticket (actual: {ethers.formatUnits(contractInfo.ticketPrice, contractInfo.tokenDecimals)})</label>
                    <div className="flex space-x-2">
                        <input type="text" value={newTicketPrice} onChange={e => setNewTicketPrice(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="Ej: 100" />
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-3 rounded">Guardar</button>
                    </div>
                </form>
                <form onSubmit={handleSetDuration} className="space-y-1">
                    <label>Duración Concurso (segundos) (actual: {contractInfo.roundDuration.toString()})</label>
                    <div className="flex space-x-2">
                        <input type="number" value={newRoundDuration} onChange={e => setNewRoundDuration(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="Ej: 86400" />
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-3 rounded">Guardar</button>
                    </div>
                </form>
                 <form onSubmit={handleSetMultiplier} className="space-y-1">
                    <label>Multiplicador Ticket (actual: {contractInfo.ticketMultiplier.toString()})</label>
                    <div className="flex space-x-2">
                        <input type="number" value={newTicketMultiplier} onChange={e => setNewTicketMultiplier(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="Ej: 1" />
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-3 rounded">Guardar</button>
                    </div>
                </form>
                 <form onSubmit={handleSetShare} className="space-y-1">
                    <label>% Premio Ganador (actual: {contractInfo.winnerSharePercent.toString()}%)</label>
                    <div className="flex space-x-2">
                        <input type="number" value={newWinnerShare} onChange={e => setNewWinnerShare(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="Ej: 80" />
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-3 rounded">Guardar</button>
                    </div>
                </form>
            </div>
        )}
        {activeTab === 'token' && (
            <div className="space-y-4 text-sm">
                 <p className="text-xs break-all">Token Actual del Concurso: {contractInfo.tokenAddress}</p>
                 <form onSubmit={handleChangeToken} className="space-y-1">
                    <label>Cambiar Dirección del Token del Concurso</label>
                    <div className="flex space-x-2">
                        <input type="text" value={newTokenAddress} onChange={e => setNewTokenAddress(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="0x..." />
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 px-3 rounded">Cambiar</button>
                    </div>
                </form>
                 <form onSubmit={handleWithdraw} className="space-y-1 border-t border-slate-700 pt-4 mt-4">
                    <label className="font-semibold">Retirar Fondos del Contrato</label>
                    <div className="flex items-center space-x-2">
                         <input type="text" value={withdrawTokenAddress} onChange={e => setWithdrawTokenAddress(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="Dirección del token a retirar" />
                         <button type="button" onClick={handleCheckBalance} disabled={isCheckingBalance} className="bg-gray-600 hover:bg-gray-700 px-3 py-2 rounded text-xs">
                            {isCheckingBalance ? '...' : 'Verificar Saldo'}
                         </button>
                    </div>
                    {balanceError && <p className="text-red-400 text-xs mt-1">{balanceError}</p>}
                    {checkedBalance && <p className="text-green-400 text-xs mt-1">Saldo en contrato: {checkedBalance}</p>}

                     <div className="flex space-x-2 pt-2">
                        <input type="text" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="Cantidad a retirar" />
                        <button type="submit" className="bg-green-600 hover:bg-green-700 px-3 rounded">Retirar</button>
                    </div>
                </form>
            </div>
        )}
        {activeTab === 'owner' && (
             <div className="space-y-4 text-sm">
                 <form onSubmit={handleTransferOwnership} className="space-y-1">
                    <label>Transferir Propiedad</label>
                    <div className="flex space-x-2">
                        <input type="text" value={newOwnerAddress} onChange={e => setNewOwnerAddress(e.target.value)} className="w-full bg-slate-700 p-2 rounded" placeholder="0x... (nuevo dueño)" />
                        <button type="submit" className="bg-red-600 hover:bg-red-700 px-3 rounded">Transferir</button>
                    </div>
                </form>
            </div>
        )}
        {activeTab === 'history' && (
             <HistoryPanel winnersHistory={winnersHistory} contractInfo={contractInfo} />
        )}
       </div>
    )
  }

  return (
    <div className="bg-slate-800 p-4 md:p-6 rounded-lg shadow-lg animate-fadeIn">
        <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-violet-400 flex items-center">
                 <TrophyIcon /> <span className="ml-2">{isOwner ? 'Panel de Admin / Historial' : 'Historial de Concursos'}</span>
            </h2>
        </div>
        
        {isOwner && (
            <div className="flex space-x-1 border-b border-slate-700 mb-4">
                <button onClick={() => setActiveTab('history')} className={`px-3 py-2 text-sm font-semibold ${activeTab === 'history' ? 'border-b-2 border-violet-400 text-white' : 'text-slate-400'}`}>Historial</button>
                <button onClick={() => setActiveTab('config')} className={`px-3 py-2 text-sm font-semibold ${activeTab === 'config' ? 'border-b-2 border-violet-400 text-white' : 'text-slate-400'}`}>Configuración</button>
                <button onClick={() => setActiveTab('token')} className={`px-3 py-2 text-sm font-semibold ${activeTab === 'token' ? 'border-b-2 border-violet-400 text-white' : 'text-slate-400'}`}>Token y Fondos</button>
                <button onClick={() => setActiveTab('owner')} className={`px-3 py-2 text-sm font-semibold ${activeTab === 'owner' ? 'border-b-2 border-violet-400 text-white' : 'text-slate-400'}`}>Propiedad</button>
            </div>
        )}

        {isOwner ? renderAdminPanel() : <HistoryPanel winnersHistory={winnersHistory} contractInfo={contractInfo} />}
    </div>
  );
};