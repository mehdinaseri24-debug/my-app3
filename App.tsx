import React, { useState, useCallback, useEffect } from 'react';
import { Header } from './components/Header';
import { SignalForm } from './components/SignalInput';
import { ResultDisplay } from './components/ResultDisplay';
import { CapitalDisplay } from './components/CapitalDisplay';
import { calculateLotSize } from './services/geminiService';
import type { CalculationResult, SignalData } from './types';
import { LoadingSpinner } from './components/LoadingSpinner';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submittedSignal, setSubmittedSignal] = useState<Omit<SignalData, 'accountBalance'> | null>(null);
  const [capital, setCapital] = useState<number>(() => {
    try {
      const savedCapital = localStorage.getItem('forexCalculatorCapital');
      return savedCapital ? parseFloat(savedCapital) : 500;
    } catch (e) {
      console.error("Failed to read capital from localStorage", e);
      return 500;
    }
  });
  const [riskPercent, setRiskPercent] = useState<string>(() => {
    try {
      const savedRisk = localStorage.getItem('forexCalculatorRisk');
      return savedRisk ? savedRisk : '3';
    } catch (e) {
      console.error("Failed to read risk from localStorage", e);
      return '3';
    }
  });

  const handleCapitalChange = useCallback((newCapital: number) => {
    setCapital(newCapital);
    try {
      localStorage.setItem('forexCalculatorCapital', newCapital.toString());
    } catch (e) {
      console.error("Failed to save capital to localStorage", e);
    }
  }, []);

  useEffect(() => {
    try {
      if (riskPercent) {
        localStorage.setItem('forexCalculatorRisk', riskPercent);
      }
    } catch (e) {
      console.error("Failed to save risk to localStorage", e);
    }
  }, [riskPercent]);

  const handleCalculate = useCallback(async (data: Omit<SignalData, 'accountBalance' | 'riskPercent'>) => {
    setIsLoading(true);
    setResult(null);
    setError(null);
    const riskValue = parseFloat(riskPercent);
    if (isNaN(riskValue) || riskValue <= 0) {
      setError("لطفاً درصد ریسک معتبری وارد کنید.");
      setIsLoading(false);
      return;
    }

    setSubmittedSignal({ ...data, riskPercent: riskValue });

    try {
      const completeSignalData: SignalData = {
        ...data,
        riskPercent: riskValue,
        accountBalance: capital,
      };
      const calculationResult = await calculateLotSize(completeSignalData);
      setResult(calculationResult);
    } catch (e) {
      console.error(e);
      setError("خطا در محاسبه. لطفاً ورودی‌های خود را بررسی کرده و دوباره امتحان کنید. مطمئن شوید که قیمت فعلی را به درستی وارد کرده‌اید.");
    } finally {
      setIsLoading(false);
    }
  }, [capital, riskPercent]);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center p-4 sm:p-6">
      <div className="w-full max-w-2xl mx-auto">
        <Header />
        <main className="mt-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <CapitalDisplay capital={capital} onCapitalChange={handleCapitalChange} />
            <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 text-center">
              <h2 className="text-lg font-medium text-gray-300">درصد ریسک</h2>
              <div className="mt-1 flex items-center justify-center gap-2 group">
                <input
                  type="number"
                  value={riskPercent}
                  onChange={(e) => setRiskPercent(e.target.value)}
                  className="text-4xl font-bold text-blue-400 bg-transparent text-center w-36 border-b-2 border-blue-500 focus:outline-none transition-all"
                  step="1"
                  min="1"
                  aria-label="درصد ریسک"
                />
                <span className="text-4xl font-bold text-blue-400">%</span>
              </div>
              <p className="text-xs text-gray-500 mt-2">درصد ریسک به ازای هر معامله</p>
            </div>
          </div>
          <SignalForm 
            onSubmit={handleCalculate} 
            isLoading={isLoading} 
          />
          {isLoading && <LoadingSpinner />}
          <ResultDisplay result={result} error={error} signalData={submittedSignal} />
        </main>
      </div>
    </div>
  );
};

export default App;
