import React from 'react';
import { Check, Copy, RefreshCw, Wifi } from 'lucide-react';
import { ApiCallFn } from '../../types/api';
import { PublicRestaurantState, TableState, TicTacToeGame } from '../../types/restaurant';
import { GuestLangMode, bi } from '../../utils/urduGuestCopy';

interface GuestZoneTabProps {
  state: PublicRestaurantState;
  table: TableState;
  lang: GuestLangMode;
  wifiCopied: boolean;
  rewardPct: number;
  gameMode: 'pvp_tables' | 'vs_bot';
  setGameMode: (m: 'pvp_tables' | 'vs_bot') => void;
  opponentTable: string;
  setOpponentTable: (tId: string) => void;
  playerSymbol: 'X' | 'O';
  setPlayerSymbol: (sym: 'X' | 'O') => void;
  activeGame: TicTacToeGame;
  handleCopyWifi: () => void;
  setConnectPromptOpen: (open: boolean) => void;
  handleGameCell: (idx: number) => void;
  handleResetGame: () => void;
  apiCall: ApiCallFn;
}

export const GuestZoneTab: React.FC<GuestZoneTabProps> = ({
  state,
  table,
  lang,
  wifiCopied,
  rewardPct,
  gameMode,
  setGameMode,
  opponentTable,
  setOpponentTable,
  playerSymbol,
  setPlayerSymbol,
  activeGame,
  handleCopyWifi,
  setConnectPromptOpen,
  handleGameCell,
  handleResetGame,
  apiCall,
}) => {
  const isUr = lang === 'ur';

  return (
    <div className="space-y-4 pb-2">
      {/* Free WiFi Card */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Wifi className="w-4 h-4" />
            </span>
            <div>
              <div className={`text-xs font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
                {bi(lang, 'Free WiFi', 'مفت وائی فائی')}
              </div>
              <div className="text-[11px] font-mono text-stone-500">
                {state.settings.wifiSsid}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConnectPromptOpen(true)}
            className="text-xs font-bold text-[#8B1E3F]"
          >
            {bi(lang, 'QR', 'کیو آر')}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 bg-stone-50 border border-stone-200/80 rounded-2xl px-3.5 py-2.5">
          <span className="font-mono text-sm font-extrabold text-stone-900">
            {state.settings.wifiPassword}
          </span>
          <button
            type="button"
            onClick={handleCopyWifi}
            className="px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-stone-800 inline-flex items-center gap-1.5 shadow-2xs"
          >
            {wifiCopied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">{bi(lang, 'Copied', 'کاپی')}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{bi(lang, 'Copy', 'کاپی')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Loyalty Rewards Ring Card */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] flex items-center gap-4">
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#E7E5E4" strokeWidth="10" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="#8B1E3F"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - rewardPct / 100)}`}
            />
          </svg>
          <span className="absolute text-xs font-extrabold font-mono tabular-nums text-stone-900">
            {table.rewards.points}
          </span>
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className={`text-xs font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            {bi(lang, table.rewards.rewardName, 'مفت چوکو لاوا کیک انعام')}
          </div>
          <div className="text-[11px] text-stone-500">
            {table.rewards.points >= table.rewards.nextRewardAt
              ? bi(lang, 'Ready to redeem!', 'انعام تیار ہے!')
              : `${table.rewards.nextRewardAt - table.rewards.points} pts left`}
          </div>
          <button
            type="button"
            disabled={table.rewards.points < table.rewards.nextRewardAt}
            onClick={() =>
              apiCall(
                '/api/guest/redeem-reward',
                'POST',
                { tableId: table.id },
                'Free dessert redeemed!'
              )
            }
            className="px-4 py-1.5 rounded-xl bg-[#8B1E3F] text-white text-xs font-bold disabled:bg-stone-100 disabled:text-stone-400"
          >
            {bi(lang, 'Redeem', 'حاصل کریں')}
          </button>
        </div>
      </div>

      {/* Tic-Tac-Toe Mini Game */}
      <div className="bg-white border border-stone-200/80 rounded-3xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-3.5">
        <div className="flex items-center justify-between">
          <span className={`text-sm font-extrabold text-stone-900 ${isUr ? 'font-urdu leading-[1.8]' : ''}`}>
            {bi(lang, 'Tic-Tac-Toe', 'ٹک ٹیک ٹو')}
          </span>
          <div className="inline-flex bg-stone-100 p-0.5 rounded-xl">
            <button
              type="button"
              onClick={() => setGameMode('vs_bot')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg ${
                gameMode === 'vs_bot' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
              }`}
            >
              {bi(lang, 'Bot', 'بوٹ')}
            </button>
            <button
              type="button"
              onClick={() => setGameMode('pvp_tables')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg ${
                gameMode === 'pvp_tables' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
              }`}
            >
              {bi(lang, 'Table', 'ٹیبل')}
            </button>
          </div>
        </div>

        {gameMode === 'pvp_tables' && (
          <div className="flex items-center justify-between text-xs">
            <select
              value={opponentTable}
              onChange={(e) => setOpponentTable(e.target.value)}
              className="border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs bg-stone-50"
            >
              {state.tables
                .filter((t) => t.id !== table.id)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    vs {t.label}
                  </option>
                ))}
            </select>
            <div className="flex items-center gap-1">
              {(['X', 'O'] as const).map((sym) => (
                <button
                  key={sym}
                  type="button"
                  onClick={() => setPlayerSymbol(sym)}
                  className={`w-7 h-7 rounded-lg text-xs font-bold ${
                    playerSymbol === sym
                      ? 'bg-[#8B1E3F] text-white'
                      : 'bg-stone-100 text-stone-600'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5 max-w-[216px] mx-auto">
          {activeGame.board.map((cell, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleGameCell(idx)}
              className="h-16 rounded-2xl border border-stone-200/80 bg-stone-50 hover:bg-stone-100 flex items-center justify-center text-2xl font-extrabold active:scale-95 transition-transform"
            >
              {cell === 'X' && <span className="text-[#8B1E3F]">X</span>}
              {cell === 'O' && <span className="text-stone-800">O</span>}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-stone-100">
          <span className="font-bold text-stone-700">
            {activeGame.winner === 'draw'
              ? bi(lang, 'Draw!', 'برابر!')
              : activeGame.winner
              ? `${activeGame.winner} wins!`
              : `${bi(lang, 'Turn', 'باری')}: ${activeGame.turn}`}
          </span>
          <button
            type="button"
            onClick={handleResetGame}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8B1E3F]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{bi(lang, 'Reset', 'دوبارہ')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
