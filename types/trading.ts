// Trading & Portfolio Types

export interface Position {
  symbol: string;
  name: string;
  shares: number;
  avgCost: number;
  currentPrice: number;
  totalValue: number;
  totalGain: number;
  totalGainPercent: number;
}

export interface Transaction {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  shares: number;
  price: number;
  total: number;
  timestamp: number;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
}

export interface Portfolio {
  userId: string;
  cash: number;
  totalValue: number;
  todayChange: number;
  todayChangePercent: number;
  positions: Position[];
  transactions: Transaction[];
}

// API Request/Response Types

export interface BuyStockRequest {
  userId: string;
  symbol: string;
  shares: number;
  price: number;
}

export interface BuyStockResponse {
  success: boolean;
  message: string;
  transaction: Transaction;
  portfolio: Portfolio;
}

export interface SellStockRequest {
  userId: string;
  symbol: string;
  shares: number;
  price: number;
}

export interface SellStockResponse {
  success: boolean;
  message: string;
  transaction: Transaction;
  portfolio: Portfolio;
}

export interface PortfolioResponse {
  userId: string;
  cash: number;
  totalValue: number;
  todayChange: number;
  todayChangePercent: number;
  positions: Position[];
}

export interface BalanceResponse {
  userId: string;
  cash: number;
  buyingPower: number;
}
