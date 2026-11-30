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
  return (
    <div className="space-y-3">
      <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wifi className="w-4 h-4 text-[#8B1E3F]" />
            <span className="text-xs font-bold text-gray-900">
              {bi(
                lang,
                `WiFi ka Password Lain · ${state.settings.wifiSsid}`,
                'وائی فائی کا پاسورڈ لیں'
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConnectPromptOpen(true)}
            className="text-[11px] font-bold text-[#8B1E3F] hover:underline"
          >
            {bi(lang, 'Connect Help', 'کنیکٹ مدد')}
          </button>
        </div>
        <p className="text-[11px] text-gray-500 leading-snug">
          {bi(
            lang,
            'No WiFi before scanning? Copy password or scan WiFi QR below to connect free WiFi.',
            'کیو آر اسکین کرنے کے بعد یہ پاسورڈ کاپی کریں یا وائی فائی کیو آر اسکین کر کے کنیکٹ کریں۔'
          )}
        </p>
        <div className="flex items-center justify-between gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          <div>
            <div className="text-[10px] text-gray-500 font-semibold">
              {state.settings.wifiSsid}
            </div>
            <span className="font-mono text-sm font-bold text-gray-900">
              {state.settings.wifiPassword}
            </span>
          </div>
          <button
            onClick={handleCopyWifi}
            className="px-2.5 py-1.5 rounded-md bg-white border border-gray-200 text-xs font-semibold text-gray-800 inline-flex items-center gap-1"
          >
            {wifiCopied ? (
              <>
                <Check className="w-3 h-3 text-emerald-600" />
                <span className="text-emerald-700">
                  {bi(lang, 'Copied', 'کاپی ہو گیا')}
                </span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3" />
                <span>{bi(lang, 'Copy', 'کاپی')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-4 flex items-center gap-4">
        <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#E5E7EB" strokeWidth="10" />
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
          <span className="absolute text-xs font-bold font-mono tabular-nums">
            {table.rewards.points}
          </span>
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="text-xs font-bold text-gray-900">
            {bi(lang, table.rewards.rewardName, 'مفت چوکو لاوا کیک انعام')}
          </div>
          <div className="text-[11px] text-gray-500">
            {table.rewards.points >= table.rewards.nextRewardAt
              ? bi(lang, 'Reward unlocked!', 'انعام حاصل کریں!')
              : `${table.rewards.nextRewardAt - table.rewards.points} pts left`}
          </div>
          <button
            disabled={table.rewards.points < table.rewards.nextRewardAt}
            onClick={() =>
              apiCall(
                '/api/guest/redeem-reward',
                'POST',
                { tableId: table.id },
                'Free dessert redeemed!'
              )
            }
            className="px-3 py-1.5 rounded-lg bg-[#8B1E3F] text-white text-[11px] font-semibold disabled:bg-gray-100 disabled:text-gray-400"
          >
            {bi(lang, 'Redeem', 'حاصل کریں')}
          </button>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-gray-900">
            {bi(lang, 'Tic-Tac-Toe', 'ٹک ٹیک ٹو گیم')}
          </span>
          <div className="inline-flex bg-gray-100 p-0.5 rounded-lg">
            <button
              onClick={() => setGameMode('vs_bot')}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md ${
                gameMode === 'vs_bot' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
              }`}
            >
              {bi(lang, 'vs Bot', 'بوٹ')}
            </button>
            <button
              onClick={() => setGameMode('pvp_tables')}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md ${
                gameMode === 'pvp_tables' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500'
              }`}
            >
              {bi(lang, 'vs Table', 'دوسری ٹیبل')}
            </button>
          </div>
        </div>

        {gameMode === 'pvp_tables' && (
          <div className="flex items-center justify-between text-xs">
            <select
              value={opponentTable}
              onChange={(e) => setOpponentTable(e.target.value)}
              className="border border-gray-200 rounded-md px-2 py-1 text-xs bg-gray-50"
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
                  onClick={() => setPlayerSymbol(sym)}
                  className={`w-6 h-6 rounded text-xs font-bold ${
                    playerSymbol === sym
                      ? 'bg-[#8B1E3F] text-white'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {sym}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 max-w-[200px] mx-auto">
          {activeGame.board.map((cell, idx) => (
            <button
              key={idx}
              onClick={() => handleGameCell(idx)}
              className="h-14 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 flex items-center justify-center text-xl font-extrabold"
            >
              {cell === 'X' && <span className="text-[#8B1E3F]">X</span>}
              {cell === 'O' && <span className="text-gray-800">O</span>}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100">
          <span className="font-semibold text-gray-700">
            {activeGame.winner === 'draw'
              ? bi(lang, 'Draw!', 'میچ برابر!')
              : activeGame.winner
              ? `${activeGame.winner} wins!`
              : `${bi(lang, 'Turn', 'باری')}: ${activeGame.turn}`}
          </span>
          <button
            onClick={handleResetGame}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E3F]"
          >
            <RefreshCw className="w-3 h-3" />
            <span>{bi(lang, 'Reset', 'نیا راؤنڈ')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
