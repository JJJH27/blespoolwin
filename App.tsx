import React, { useState, useEffect, useCallback } from 'react';
import { ethers, BrowserProvider, Contract, JsonRpcProvider } from 'ethers';
import {
  LOTTERY_CONTRACT_ADDRESS,
  LOTTERY_ABI,
  ERC20_ABI,
  TUXA_NETWORK,
  TOKEN_DECIMALS
} from './constants';
import {
  RoundInfo,
  WinnerRecord,
  ContractInfo,
  UserLotteryData,
  Toast,
} from './types';
import { CurrentRoundPanel } from './components/UpcomingBlocks';
import { PlayerPanel } from './components/TransactionPad';
import { AdminAndHistoryPanel } from './components/MinedBlocks';
import { WalletIcon, TicketIcon } from './components/icons';

// Extend the Window interface to include ethereum
declare global {
  interface Window {
    ethereum?: any;
  }
}

const App: React.FC = () => {
  // Connection and contract states
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [lotteryContract, setLotteryContract] = useState<Contract | null>(null);
  const [isOwner, setIsOwner] = useState<boolean>(false);
  const [account, setAccount] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // DApp data states
  const [contractInfo, setContractInfo] = useState<ContractInfo | null>(null);
  const [roundInfo, setRoundInfo] = useState<RoundInfo | null>(null);
  const [userLotteryData, setUserLotteryData] = useState<UserLotteryData | null>(null);
  const [winnersHistory, setWinnersHistory] = useState<WinnerRecord[]>([]);

  // UI states
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 5000);
  };

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  };

  const handleTransaction = async (
    txPromise: Promise<ethers.ContractTransactionResponse>,
    successMessage: string,
    options?: { reloadOnSuccess?: boolean }
  ) => {
    try {
      addToast('Enviando transacción...', 'info');
      const tx = await txPromise;
      addToast('Transacción pendiente...', 'info');
      await tx.wait();
      addToast(successMessage, 'success');
      
      if (options?.reloadOnSuccess) {
        // Fallback for rare cases, but prefer fetchData
        fetchData();
      } else {
        fetchData(); // Refresh all data for other transactions
      }

    } catch (e: any) {
      console.error("Transaction failed:", e);
      const errorMessage = e.reason || e.message || 'La transacción ha fallado.';
      addToast(`Error: ${errorMessage}`, 'error');
      throw e; // Re-throw to be caught by caller if needed
    }
  };

  // --- Core Web3 Functions ---
  const connectWallet = useCallback(async () => {
    if (!window.ethereum) {
      addToast('MetaMask no está instalado.', 'error');
      setError('Por favor, instala MetaMask para usar esta DApp.');
      return;
    }
    try {
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      const network = await browserProvider.getNetwork();

      if (network.chainId.toString() !== TUXA_NETWORK.id) {
        try {
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: `0x${parseInt(TUXA_NETWORK.id).toString(16)}` }],
          });
          // After switching, re-initialize without reloading
          const newProvider = new ethers.BrowserProvider(window.ethereum);
          setProvider(newProvider);
          const currentSigner = await newProvider.getSigner();
          setSigner(currentSigner);
          const userAddress = await currentSigner.getAddress();
          setAccount(userAddress);
          const contract = new ethers.Contract(LOTTERY_CONTRACT_ADDRESS, LOTTERY_ABI, currentSigner);
          setLotteryContract(contract);
          return;
        } catch (switchError: any) {
          if (switchError.code === 4902) {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: `0x${parseInt(TUXA_NETWORK.id).toString(16)}`,
                  chainName: TUXA_NETWORK.name,
                  rpcUrls: TUXA_NETWORK.rpcUrls,
                  nativeCurrency: TUXA_NETWORK.nativeCurrency,
                  blockExplorerUrls: TUXA_NETWORK.blockExplorerUrls,
                },
              ],
            });
            // After adding, re-initialize without reloading
            const newProvider = new ethers.BrowserProvider(window.ethereum);
            setProvider(newProvider);
            const currentSigner = await newProvider.getSigner();
            setSigner(currentSigner);
            const userAddress = await currentSigner.getAddress();
            setAccount(userAddress);
            const contract = new ethers.Contract(LOTTERY_CONTRACT_ADDRESS, LOTTERY_ABI, currentSigner);
            setLotteryContract(contract);
            return;
          }
           addToast('No se pudo cambiar a la red de Tuxa.', 'error');
          return;
        }
      }

      setProvider(browserProvider);
      const currentSigner = await browserProvider.getSigner();
      setSigner(currentSigner);
      const userAddress = await currentSigner.getAddress();
      setAccount(userAddress);

      const contract = new ethers.Contract(LOTTERY_CONTRACT_ADDRESS, LOTTERY_ABI, currentSigner);
      setLotteryContract(contract);
    } catch (e) {
      console.error("Error connecting wallet:", e);
      setError('Error al conectar la billetera. Por favor, inténtalo de nuevo.');
    }
  }, []);

  // --- Data Fetching ---
  const fetchData = useCallback(async () => {
    setError(null);
    try {
      // Use a read-only provider for initial/public data
      const readProvider = new JsonRpcProvider(TUXA_NETWORK.rpcUrls[0]);
      const contract = new ethers.Contract(LOTTERY_CONTRACT_ADDRESS, LOTTERY_ABI, readProvider);

      const [
        currentRoundId,
        ticketPrice,
        roundDuration,
        ticketMultiplier,
        winnerSharePercent,
        tokenAddress,
        owner,
        history
      ] = await Promise.all([
        contract.currentRoundId(),
        contract.ticketPrice(),
        contract.roundDuration(),
        contract.ticketMultiplier(),
        contract.winnerSharePercent(),
        contract.ticketToken(),
        contract.owner(),
        contract.getWinnersHistory()
      ]);

      let tokenSymbol = 'TKN';
      let tokenDecimals = 18;
      try {
        const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, readProvider);
        [tokenSymbol, tokenDecimals] = await Promise.all([
            tokenContract.symbol(),
            tokenContract.decimals()
        ]);
      } catch (tokenError) {
        console.warn("Could not fetch token details. Using defaults.", tokenError);
      }


      setContractInfo({
        ticketPrice,
        roundDuration,
        ticketMultiplier,
        winnerSharePercent,
        tokenAddress,
        tokenSymbol,
        tokenDecimals: Number(tokenDecimals),
      });

      const currentRoundInfo = await contract.getRoundInfo(currentRoundId);
      setRoundInfo(currentRoundInfo);
      setWinnersHistory(history);

      if (account && signer) {
        const userContract = new ethers.Contract(LOTTERY_CONTRACT_ADDRESS, LOTTERY_ABI, signer);
        const userTokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);

        const [
          tokenBalance,
          pendingRewards,
          myWins
        ] = await Promise.all([
          userTokenContract.balanceOf(account),
          userContract.pendingRewards(account),
          userContract.getMyWins()
        ]);
        
        setUserLotteryData({
          address: account,
          tokenBalance,
          pendingRewards,
          myWins,
        });

        setIsOwner(owner.toLowerCase() === account.toLowerCase());
      }
    } catch (e) {
      console.error("Failed to fetch contract data:", e);
      setError('Error al cargar los datos del contrato. ¿Estás en la red correcta?');
    }
  }, [account, signer]);

  useEffect(() => {
    const initialLoad = async () => {
        setIsLoading(true);
        await fetchData();
        setIsLoading(false);
    }
    initialLoad();
  }, [fetchData]);

    // Setup event listeners
  useEffect(() => {
    const readProvider = new JsonRpcProvider(TUXA_NETWORK.rpcUrls[0]);
    const contract = new ethers.Contract(LOTTERY_CONTRACT_ADDRESS, LOTTERY_ABI, readProvider);

    const onRoundEnded = (roundId: bigint, winner: string, reward: bigint) => {
        addToast(`¡Concurso #${roundId} finalizado! Ganador: ${winner.slice(0, 6)}...`, 'success');
        
        // Optimistic update for the winner
        if (account && winner.toLowerCase() === account.toLowerCase()) {
            setUserLotteryData(prev => {
                if (!prev) return null;
                const newWinRecord: WinnerRecord = {
                    roundId,
                    winner,
                    reward,
                    timestamp: BigInt(Math.floor(Date.now() / 1000)),
                };
                return {
                    ...prev,
                    pendingRewards: prev.pendingRewards + reward,
                    myWins: [...prev.myWins, newWinRecord],
                };
            });
        }
        
        // Fetch all data for consistency
        fetchData();
    };
    const onTicketPurchased = () => {
        fetchData(); // simple refresh
    };

    contract.on("RoundEnded", onRoundEnded);
    contract.on("TicketPurchased", onTicketPurchased);
    
    return () => {
      contract.off("RoundEnded", onRoundEnded);
      contract.off("TicketPurchased", onTicketPurchased);
    };
  }, [fetchData, account]);


  // --- Contract Write Functions ---
  const buyTickets = async (amount: number, tokenAddress: string) => {
    if (!lotteryContract || !signer || !contractInfo) return;
    const cost = contractInfo.ticketPrice * BigInt(amount);
    const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, signer);

    try {
      const allowance = await tokenContract.allowance(await signer.getAddress(), LOTTERY_CONTRACT_ADDRESS);

      if (allowance < cost) {
        addToast('Aprobación requerida...', 'info');
        const approveTx = await tokenContract.approve(LOTTERY_CONTRACT_ADDRESS, cost);
        addToast('Esperando aprobación...', 'info');
        await approveTx.wait();
        addToast('Aprobación exitosa. Realizando compra...', 'success');
      }
      
      await handleTransaction(
          lotteryContract.buyTickets(amount),
          `¡${amount} ticket(s) comprados con éxito!`
      );
    } catch(e) {
        // Error is already handled by handleTransaction or in the manual catch block.
        console.error("Buy tickets flow failed", e);
    }
  };

  const endRound = async () => {
    if (!lotteryContract || !roundInfo) return;

    // Check if the round is already finished before sending a transaction
    const currentRoundOnChain = await lotteryContract.getRoundInfo(roundInfo.id);
    if (currentRoundOnChain.finished) {
        addToast("Alguien ya finalizó este concurso. Actualizando...", 'info');
        fetchData(); // Just refresh the data
        return;
    }

    await handleTransaction(
      lotteryContract.endRound(), 
      "Concurso finalizado y sorteo realizado."
    );
  };

  const withdrawReward = async () => {
    if (!lotteryContract) return;
    await handleTransaction(lotteryContract.withdrawReward(), "¡Premio retirado con éxito!");
  };

  // --- Admin Functions ---
  const admin_changeToken = async (newToken: string) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.changeToken(newToken), "Token del concurso cambiado.");
  };
  const admin_setTicketPrice = async (price: bigint) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.setTicketPrice(price), "Precio del ticket actualizado.");
  };
  const admin_setRoundDuration = async (duration: number) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.setRoundDuration(duration), "Duración del concurso actualizada.");
  };
    const admin_setTicketMultiplier = async (multiplier: number) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.setTicketMultiplier(multiplier), "Multiplicador de tickets actualizado.");
  };
  const admin_setWinnerShare = async (share: number) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.setWinnerSharePercent(share), "Porcentaje del ganador actualizado.");
  };
  const admin_withdrawTokens = async (token: string, amount: bigint) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.withdrawTokens(token, amount), "Tokens retirados del contrato.");
  };
  const admin_transferOwnership = async (newOwner: string) => {
    if (!lotteryContract || !isOwner) return;
    await handleTransaction(lotteryContract.transferOwnership(newOwner), "Propiedad del contrato transferida.");
  };


  // --- Render Logic ---
  const renderContent = () => {
    if (isLoading) {
      return <div className="text-center p-10">Cargando datos del concurso...</div>;
    }
    if (error) {
      return <div className="text-center p-10 text-red-400">{error}</div>;
    }
    if (!roundInfo || !contractInfo) {
      return <div className="text-center p-10">No se pudieron cargar los datos.</div>;
    }

    return (
      <>
        <div className="w-full lg:w-3/4 xl:w-2/3 mx-auto mb-6">
            <CurrentRoundPanel
                roundInfo={roundInfo}
                contractInfo={contractInfo}
                buyTickets={buyTickets}
                endRound={endRound}
                userAddress={account}
             />
        </div>
        <div className="w-full lg:w-3/4 xl:w-2/3 mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
            <PlayerPanel
                userLotteryData={userLotteryData}
                contractInfo={contractInfo}
                withdrawReward={withdrawReward}
            />
            <AdminAndHistoryPanel
                isOwner={isOwner}
                winnersHistory={winnersHistory}
                contractInfo={contractInfo}
                provider={provider}
                adminFunctions={{
                    changeToken: admin_changeToken,
                    setTicketPrice: admin_setTicketPrice,
                    setRoundDuration: admin_setRoundDuration,
                    setTicketMultiplier: admin_setTicketMultiplier,
                    setWinnerShare: admin_setWinnerShare,
                    withdrawTokens: admin_withdrawTokens,
                    transferOwnership: admin_transferOwnership,
                }}
            />
        </div>
      </>
    );
  };
  
  return (
    <div className="bg-slate-900 text-slate-300 min-h-screen">
       <header className="p-4 border-b border-slate-700 flex items-center justify-between sticky top-0 bg-slate-900/80 backdrop-blur-sm z-10">
        <div className="flex items-center space-x-3">
            <TicketIcon />
            <h1 className="text-2xl font-bold text-violet-400">Blespool Win</h1>
        </div>
        {account ? (
          <div className="bg-slate-800 text-sm font-semibold px-4 py-2 rounded-lg flex items-center space-x-2">
            <WalletIcon />
            <span>{`${account.slice(0, 6)}...${account.slice(-4)}`}</span>
          </div>
        ) : (
          <button
            onClick={connectWallet}
            className="bg-violet-600 hover:bg-violet-700 text-white font-bold py-2 px-4 rounded-lg flex items-center space-x-2 transition-colors"
          >
            <WalletIcon />
            <span>Conectar Billetera</span>
          </button>
        )}
      </header>

      <main className="p-4 md:p-6">
        {renderContent()}
      </main>

       {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 space-y-2">
        {toasts.map(toast => (
          <div key={toast.id} className={`px-4 py-2 rounded-lg shadow-lg text-white animate-fadeIn ${
            toast.type === 'success' ? 'bg-green-600' :
            toast.type === 'error' ? 'bg-red-600' : 'bg-blue-600'
          }`}>
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;