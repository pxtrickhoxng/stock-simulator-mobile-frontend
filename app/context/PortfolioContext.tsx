import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Portfolio, Position } from '@/types/trading';
import * as tradingApi from '@/api/tradingApi';
import * as stockApi from '@/api/stockApi';

interface PortfolioContextType {
  // State
  portfolio: Portfolio | null;
  loading: boolean;
  error: string | null;

  // Actions
  buyStock: (symbol: string, shares: number, price: number) => Promise<void>;
  sellStock: (symbol: string, shares: number, price: number) => Promise<void>;
  refreshPortfolio: () => Promise<void>;
  getPosition: (symbol: string) => Position | null;
}

const PortfolioContext = createContext<PortfolioContextType | undefined>(undefined);

export const usePortfolio = () => {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
};

export const PortfolioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // TODO: Replace with actual user ID from auth
  const userId = 'demo-user-123';

  const refreshPortfolio = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const portfolioData = await tradingApi.getPortfolio(userId);

      // Fetch current prices for all positions
      if (portfolioData.positions && portfolioData.positions.length > 0) {
        const quotes = await Promise.all(portfolioData.positions.map(pos => stockApi.getQuote(pos.symbol)));

        // Update positions with current prices
        const updatedPositions = portfolioData.positions.map((pos, index) => {
          const currentPrice = quotes[index].currentPrice;
          const totalValue = pos.shares * currentPrice;
          const totalGain = totalValue - pos.shares * pos.avgCost;
          const totalGainPercent = (totalGain / (pos.shares * pos.avgCost)) * 100;

          return {
            ...pos,
            currentPrice,
            totalValue,
            totalGain,
            totalGainPercent,
          };
        });

        // Calculate total portfolio value
        const totalPositionsValue = updatedPositions.reduce((sum, pos) => sum + pos.totalValue, 0);
        const totalValue = portfolioData.cash + totalPositionsValue;

        // Calculate today's change (would need opening prices from backend)
        const todayChange = portfolioData.todayChange || 0;
        const todayChangePercent = portfolioData.todayChangePercent || 0;

        setPortfolio({
          userId: portfolioData.userId,
          cash: portfolioData.cash,
          totalValue,
          todayChange,
          todayChangePercent,
          positions: updatedPositions,
          transactions: [],
        });
      } else {
        setPortfolio({
          userId: portfolioData.userId,
          cash: portfolioData.cash,
          totalValue: portfolioData.cash,
          todayChange: 0,
          todayChangePercent: 0,
          positions: [],
          transactions: [],
        });
      }
    } catch (err) {
      console.error('Failed to refresh portfolio:', err);
      setError(err instanceof Error ? err.message : 'Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const buyStock = async (symbol: string, shares: number, price: number) => {
    try {
      setError(null);
      const response = await tradingApi.buyStock({
        userId,
        symbol,
        shares,
        price,
      });

      if (response.success) {
        await refreshPortfolio();
      } else {
        throw new Error(response.message || 'Failed to buy stock');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to buy stock';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const sellStock = async (symbol: string, shares: number, price: number) => {
    try {
      setError(null);
      const response = await tradingApi.sellStock({
        userId,
        symbol,
        shares,
        price,
      });

      if (response.success) {
        await refreshPortfolio();
      } else {
        throw new Error(response.message || 'Failed to sell stock');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to sell stock';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const getPosition = (symbol: string): Position | null => {
    if (!portfolio) return null;
    return portfolio.positions.find(pos => pos.symbol === symbol) || null;
  };

  useEffect(() => {
    refreshPortfolio();
  }, [refreshPortfolio]);

  const value: PortfolioContextType = {
    portfolio,
    loading,
    error,
    buyStock,
    sellStock,
    refreshPortfolio,
    getPosition,
  };

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>;
};
