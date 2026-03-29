import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RefreshCw, Trophy, RotateCcw, Play, Download } from 'lucide-react';

type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';

interface Card {
  suit: Suit;
  rank: Rank;
  isFaceUp: boolean;
  id: string;
}

const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const RANKS: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

const getCardValue = (rank: Rank): number => {
  if (rank === 'A') return 1;
  if (rank === 'J') return 11;
  if (rank === 'Q') return 12;
  if (rank === 'K') return 13;
  return parseInt(rank);
};

const isRed = (suit: Suit) => suit === 'hearts' || suit === 'diamonds';

export default function Solitaire() {
  const [deck, setDeck] = useState<Card[]>([]);
  const [tableau, setTableau] = useState<Card[][]>([[], [], [], [], [], [], []]);
  const [foundation, setFoundation] = useState<Card[][]>([[], [], [], []]);
  const [waste, setWaste] = useState<Card[]>([]);
  const [stock, setStock] = useState<Card[]>([]);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won'>('playing');
  const [moves, setMoves] = useState(0);

  const handleDownload = async () => {
    try {
      const filename = 'Rizzos-Solitaire-Project.zip';
      const response = await fetch(`/api/user-project/export?filename=${filename}`);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to export project (Status: ${response.status})`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      alert(`Failed to download project: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const initializeGame = () => {
    const newDeck: Card[] = [];
    SUITS.forEach(suit => {
      RANKS.forEach(rank => {
        newDeck.push({ suit, rank, isFaceUp: false, id: `${rank}-${suit}` });
      });
    });

    // Shuffle
    for (let i = newDeck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
    }

    const newTableau: Card[][] = [[], [], [], [], [], [], []];
    let deckIndex = 0;
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j <= i; j++) {
        const card = newDeck[deckIndex++];
        if (j === i) card.isFaceUp = true;
        newTableau[i].push(card);
      }
    }

    setTableau(newTableau);
    setStock(newDeck.slice(deckIndex));
    setWaste([]);
    setFoundation([[], [], [], []]);
    setMoves(0);
    setGameStatus('playing');
  };

  useEffect(() => {
    initializeGame();
  }, []);

  const handleStockClick = () => {
    if (stock.length === 0) {
      setStock([...waste].reverse().map(c => ({ ...c, isFaceUp: false })));
      setWaste([]);
    } else {
      const card = stock[stock.length - 1];
      setStock(stock.slice(0, -1));
      setWaste([...waste, { ...card, isFaceUp: true }]);
    }
    setMoves(m => m + 1);
  };

  const canMoveToFoundation = (card: Card, foundationIndex: number) => {
    const targetFoundation = foundation[foundationIndex];
    if (targetFoundation.length === 0) {
      return card.rank === 'A';
    }
    const topCard = targetFoundation[targetFoundation.length - 1];
    return card.suit === topCard.suit && getCardValue(card.rank) === getCardValue(topCard.rank) + 1;
  };

  const canMoveToTableau = (card: Card, tableauIndex: number) => {
    const targetColumn = tableau[tableauIndex];
    if (targetColumn.length === 0) {
      return card.rank === 'K';
    }
    const topCard = targetColumn[targetColumn.length - 1];
    return isRed(card.suit) !== isRed(topCard.suit) && getCardValue(card.rank) === getCardValue(topCard.rank) - 1;
  };

  const checkWin = (newFoundation: Card[][]) => {
    const totalCards = newFoundation.reduce((acc, f) => acc + f.length, 0);
    if (totalCards === 52) setGameStatus('won');
  };

  const moveFromWasteToFoundation = (foundationIndex: number) => {
    if (waste.length === 0) return;
    const card = waste[waste.length - 1];
    if (canMoveToFoundation(card, foundationIndex)) {
      const newWaste = waste.slice(0, -1);
      const newFoundation = [...foundation];
      newFoundation[foundationIndex] = [...newFoundation[foundationIndex], card];
      setWaste(newWaste);
      setFoundation(newFoundation);
      setMoves(m => m + 1);
      checkWin(newFoundation);
    }
  };

  const moveFromTableauToFoundation = (colIndex: number, foundationIndex: number) => {
    const col = tableau[colIndex];
    if (col.length === 0) return;
    const card = col[col.length - 1];
    if (canMoveToFoundation(card, foundationIndex)) {
      const newTableau = [...tableau];
      newTableau[colIndex] = newTableau[colIndex].slice(0, -1);
      if (newTableau[colIndex].length > 0) {
        newTableau[colIndex][newTableau[colIndex].length - 1].isFaceUp = true;
      }
      const newFoundation = [...foundation];
      newFoundation[foundationIndex] = [...newFoundation[foundationIndex], card];
      setTableau(newTableau);
      setFoundation(newFoundation);
      setMoves(m => m + 1);
      checkWin(newFoundation);
    }
  };

  const moveFromWasteToTableau = (tableauIndex: number) => {
    if (waste.length === 0) return;
    const card = waste[waste.length - 1];
    if (canMoveToTableau(card, tableauIndex)) {
      const newWaste = waste.slice(0, -1);
      const newTableau = [...tableau];
      newTableau[tableauIndex] = [...newTableau[tableauIndex], card];
      setWaste(newWaste);
      setTableau(newTableau);
      setMoves(m => m + 1);
    }
  };

  const moveTableauToTableau = (fromCol: number, cardIndex: number, toCol: number) => {
    if (fromCol === toCol) return;
    const cardsToMove = tableau[fromCol].slice(cardIndex);
    const firstCard = cardsToMove[0];
    if (canMoveToTableau(firstCard, toCol)) {
      const newTableau = [...tableau];
      newTableau[fromCol] = newTableau[fromCol].slice(0, cardIndex);
      if (newTableau[fromCol].length > 0) {
        newTableau[fromCol][newTableau[fromCol].length - 1].isFaceUp = true;
      }
      newTableau[toCol] = [...newTableau[toCol], ...cardsToMove];
      setTableau(newTableau);
      setMoves(m => m + 1);
    }
  };

  const renderCard = (card: Card, onClick?: () => void, className?: string) => {
    const suitSymbol = {
      hearts: '♥',
      diamonds: '♦',
      clubs: '♣',
      spades: '♠'
    }[card.suit];

    return (
      <motion.div
        layoutId={card.id}
        onClick={onClick}
        className={cn(
          "w-16 h-24 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer select-none relative",
          card.isFaceUp ? "bg-white border-zinc-200" : "bg-red-600 border-red-700",
          className
        )}
      >
        {card.isFaceUp ? (
          <>
            <div className={cn("absolute top-1 left-1 font-bold text-xs", isRed(card.suit) ? "text-red-600" : "text-zinc-900")}>
              {card.rank}
            </div>
            <div className={cn("text-2xl", isRed(card.suit) ? "text-red-600" : "text-zinc-900")}>
              {suitSymbol}
            </div>
            <div className={cn("absolute bottom-1 right-1 font-bold text-xs rotate-180", isRed(card.suit) ? "text-red-600" : "text-zinc-900")}>
              {card.rank}
            </div>
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-10 h-16 border border-white/20 rounded flex items-center justify-center">
              <span className="text-white/20 text-xs font-bold">RIZZOS</span>
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-600 to-blue-600">
            Rizzos Solitaire
          </h1>
          <p className="text-zinc-500">A simple classic for your downtime.</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-4 py-2 bg-zinc-100 rounded-xl border border-zinc-200">
            <span className="text-xs text-zinc-400 uppercase font-bold mr-2">Moves</span>
            <span className="font-mono font-bold text-zinc-900">{moves}</span>
          </div>
          <button 
            onClick={initializeGame}
            className="p-3 bg-zinc-900 text-white rounded-xl hover:bg-zinc-800 transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="bg-emerald-900/10 border border-emerald-900/20 rounded-3xl p-8 min-h-[600px] relative overflow-hidden">
        {/* Top Row: Stock, Waste, Foundations */}
        <div className="flex justify-between mb-12">
          <div className="flex gap-4">
            {/* Stock */}
            <div onClick={handleStockClick} className="relative cursor-pointer">
              <div className="w-16 h-24 rounded-lg border-2 border-dashed border-emerald-900/30 flex items-center justify-center">
                {stock.length === 0 && <RotateCcw className="w-6 h-6 text-emerald-900/20" />}
              </div>
              {stock.length > 0 && renderCard(stock[stock.length - 1], undefined, "absolute top-0 left-0")}
            </div>
            {/* Waste */}
            <div className="w-16 h-24 rounded-lg border-2 border-dashed border-emerald-900/30 flex items-center justify-center">
              {waste.length > 0 && renderCard(waste[waste.length - 1], () => {
                // Auto move to foundation
                for (let i = 0; i < 4; i++) {
                  if (canMoveToFoundation(waste[waste.length - 1], i)) {
                    moveFromWasteToFoundation(i);
                    return;
                  }
                }
                // Auto move to tableau
                for (let i = 0; i < 7; i++) {
                  if (canMoveToTableau(waste[waste.length - 1], i)) {
                    moveFromWasteToTableau(i);
                    return;
                  }
                }
              })}
            </div>
          </div>

          <div className="flex gap-4">
            {foundation.map((f, i) => (
              <div 
                key={i} 
                className="w-16 h-24 rounded-lg border-2 border-dashed border-emerald-900/30 flex items-center justify-center relative"
                onClick={() => moveFromWasteToFoundation(i)}
              >
                {f.length === 0 ? (
                  <span className="text-emerald-900/20 text-2xl">A</span>
                ) : (
                  renderCard(f[f.length - 1], undefined, "absolute top-0 left-0")
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Tableau Row */}
        <div className="flex justify-between gap-4">
          {tableau.map((col, colIndex) => (
            <div key={colIndex} className="flex-1 flex flex-col items-center gap-4 min-h-[300px]">
              <div className="w-16 h-24 rounded-lg border-2 border-dashed border-emerald-900/10" />
              <div className="relative w-16">
                {col.map((card, cardIndex) => (
                  <div 
                    key={card.id} 
                    className="absolute w-16" 
                    style={{ top: `${cardIndex * 25}px` }}
                    onClick={() => {
                      if (!card.isFaceUp) return;
                      // Auto move to foundation if it's the last card
                      if (cardIndex === col.length - 1) {
                        for (let i = 0; i < 4; i++) {
                          if (canMoveToFoundation(card, i)) {
                            moveFromTableauToFoundation(colIndex, i);
                            return;
                          }
                        }
                      }
                      // Move to another tableau column
                      // This is a bit complex for auto-move, so we'll just try to find the first valid one
                      for (let i = 0; i < 7; i++) {
                        if (i !== colIndex && canMoveToTableau(card, i)) {
                          moveTableauToTableau(colIndex, cardIndex, i);
                          return;
                        }
                      }
                    }}
                  >
                    {renderCard(card)}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {gameStatus === 'won' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="absolute inset-0 bg-emerald-900/80 backdrop-blur-sm flex flex-col items-center justify-center text-white p-8 text-center z-50"
          >
            <Trophy className="w-20 h-20 text-amber-400 mb-6" />
            <h2 className="text-4xl font-bold mb-2">Victory!</h2>
            <p className="text-emerald-100 mb-8 max-w-md">
              You've successfully cleared the board in {moves} moves. Great job!
            </p>
            <button 
              onClick={initializeGame}
              className="px-8 py-4 bg-white text-emerald-900 font-bold rounded-2xl hover:bg-emerald-50 transition-all flex items-center gap-3"
            >
              <Play className="w-5 h-5" /> Play Again
            </button>
          </motion.div>
        )}
      </div>

      <div className="p-6 bg-zinc-50 rounded-3xl border border-zinc-100">
        <h3 className="font-bold text-zinc-900 mb-4">How to Play</h3>
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-zinc-500">
          <li className="flex gap-3">
            <div className="w-5 h-5 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-600 shrink-0">1</div>
            Click the stock pile to draw cards.
          </li>
          <li className="flex gap-3">
            <div className="w-5 h-5 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-600 shrink-0">2</div>
            Build foundations from Ace to King by suit.
          </li>
          <li className="flex gap-3">
            <div className="w-5 h-5 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-600 shrink-0">3</div>
            Move cards in the tableau in descending order and alternating colors.
          </li>
          <li className="flex gap-3">
            <div className="w-5 h-5 rounded-full bg-zinc-200 flex items-center justify-center text-[10px] font-bold text-zinc-600 shrink-0">4</div>
            Click cards to auto-move them to valid positions.
          </li>
        </ul>
      </div>

      {/* Download Action */}
      <div className="bg-blue-600 rounded-3xl p-8 text-white shadow-xl shadow-blue-600/20 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
            <Download className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-xl font-bold mb-1">Download Source Code</h3>
            <p className="text-blue-100 text-sm">Get the full project files and setup instructions for your own server.</p>
          </div>
        </div>
        <button
          onClick={handleDownload}
          className="w-full md:w-auto px-12 py-4 bg-white text-blue-600 rounded-2xl font-bold hover:bg-blue-50 transition-all shadow-lg"
        >
          Download .ZIP
        </button>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
