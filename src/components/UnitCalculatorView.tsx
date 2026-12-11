import React, { useState } from 'react';
import { Calculator } from 'lucide-react';
import { formatNumberID } from '../utils/formatters';

type CalcMode = 'berat' | 'panjang';

const WEIGHT_UNITS = [
  { id: 'ton', label: 'Ton', factorToBase: 1_000_000, note: '1.000 Kg' },
  { id: 'kuintal', label: 'Kuintal', factorToBase: 100_000, note: '100 Kg' },
  { id: 'kg', label: 'Kilogram (Kg)', factorToBase: 1_000, note: '10 Ons' },
  { id: 'ons', label: 'Ons', factorToBase: 100, note: '100 Gram' },
  { id: 'gram', label: 'Gram', factorToBase: 1, note: 'Satuan dasar' },
];

const LENGTH_UNITS = [
  { id: 'roll100', label: 'Roll (100m)', factorToBase: 10_000, note: '100 Meter' },
  { id: 'roll50', label: 'Roll (50m)', factorToBase: 5_000, note: '50 Meter' },
  { id: 'batang4', label: 'Batang (4m)', factorToBase: 400, note: '4 Meter' },
  { id: 'meter', label: 'Meter (m)', factorToBase: 100, note: '100 Cm' },
  { id: 'cm', label: 'Centimeter (cm)', factorToBase: 1, note: 'Satuan dasar' },
  { id: 'mm', label: 'Milimeter (mm)', factorToBase: 0.1, note: '0,1 Cm' },
];

export const UnitCalculatorView: React.FC = () => {
  const [calcMode, setCalcMode] = useState<CalcMode>('berat');
  const [calcValue, setCalcValue] = useState<string>('2.5');
  const [calcUnitId, setCalcUnitId] = useState<string>('kg');

  const activeUnits = calcMode === 'berat' ? WEIGHT_UNITS : LENGTH_UNITS;
  const currentUnit =
    activeUnits.find((u) => u.id === calcUnitId) || activeUnits[0];
  const numericInput = parseFloat(calcValue.replace(',', '.'));
  const validInput =
    Number.isFinite(numericInput) && numericInput >= 0 ? numericInput : 0;
  const baseValue = validInput * currentUnit.factorToBase;

  const handleSwitchMode = (mode: CalcMode) => {
    setCalcMode(mode);
    setCalcUnitId(mode === 'berat' ? 'kg' : 'roll50');
    setCalcValue(mode === 'berat' ? '2.5' : '1');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Kalkulator Konversi Satuan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Alat bantu kasir untuk menghitung cepat konversi berat (1 Ons = 100 Gram) dan panjang material.
        </p>
      </div>

      <div className="max-w-2xl rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
          <Calculator className="h-5 w-5 text-amber-600" />
          <h2 className="text-base font-bold text-slate-900">
            Konversi Berat & Panjang Instan
          </h2>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleSwitchMode('berat')}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                calcMode === 'berat'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Satuan Berat (Kg / Ons / Gram)
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('panjang')}
              className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                calcMode === 'panjang'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Satuan Panjang (Roll / Batang / m)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Nilai Jumlah
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={calcValue}
                onChange={(e) => setCalcValue(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm text-slate-900 tabular-nums focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Dari Satuan
              </label>
              <select
                value={currentUnit.id}
                onChange={(e) => setCalcUnitId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              >
                {activeUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-slate-200">
            <div className="bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-600">
              Hasil Konversi Setara
            </div>
            <div className="divide-y divide-slate-100">
              {activeUnits.map((unit) => {
                const converted = baseValue / unit.factorToBase;
                const isSource = unit.id === currentUnit.id;
                return (
                  <div
                    key={unit.id}
                    className={`flex items-center justify-between px-4 py-3 text-sm ${
                      isSource ? 'bg-amber-50/70 font-semibold' : 'bg-white'
                    }`}
                  >
                    <div>
                      <span className="text-slate-900">{unit.label}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        ({unit.note})
                      </span>
                    </div>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatNumberID(converted, 4)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
