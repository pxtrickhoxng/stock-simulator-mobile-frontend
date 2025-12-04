import {
  BuyStockRequest,
  BuyStockResponse,
  SellStockRequest,
  SellStockResponse,
  PortfolioResponse,
  BalanceResponse,
  Transaction,
} from '@/types/trading';

const API_BASE_URL = 'http://192.168.68.60:8080/api/trading';

// Set to true to use mock data, false to use real backend
const USE_MOCK_DATA = true;

// Mock data storage (simulates a simple in-memory database)
const mockPortfolio: PortfolioResponse = {
  userId: 'demo-user-123',
  cash: 50000.0,
  totalValue: 68234.56,
  todayChange: 1234.78,
  todayChangePercent: 2.15,
  positions: [
    {
      symbol: 'AAPL',
      name: 'Apple Inc.',
      shares: 50,
      avgCost: 175.5,
      currentPrice: 182.3,
      totalValue: 9115.0,
      totalGain: 340.0,
      totalGainPercent: 3.87,
    },
    {
      symbol: 'MSFT',
      name: 'Microsoft Corporation',
      shares: 25,
      avgCost: 360.0,
      currentPrice: 372.5,
      totalValue: 9312.5,
      totalGain: 312.5,
      totalGainPercent: 3.47,
    },
  ],
};

const mockTransactions: Transaction[] = [
  {
    id: 'txn001',
    symbol: 'AAPL',
    type: 'BUY',
    shares: 50,
    price: 175.5,
    total: 8775.0,
    timestamp: Date.now() - 86400000 * 2, // 2 days ago
    status: 'COMPLETED',
  },
  {
    id: 'txn002',
    symbol: 'MSFT',
    type: 'BUY',
    shares: 25,
    price: 360.0,
    total: 9000.0,
    timestamp: Date.now() - 86400000, // 1 day ago
    status: 'COMPLETED',
  },
];

const fetchApi = async <T>(endpoint: string, options?: RequestInit): Promise<T> => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `API Error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch ${endpoint}:`, error);
    throw error;
  }
};

/**
 * Buy stocks
 * POST /api/trading/buy
 *
 * Request Body:
 * {
 *   "userId": "user123",
 *   "symbol": "AAPL",
 *   "shares": 10,
 *   "price": 178.23
 * }
 *
 * Response:
 * {
 *   "success": true,
 *   "message": "Successfully bought 10 shares of AAPL",
 *   "transaction": { ... },
 *   "portfolio": { ... }
 * }
 */
export const buyStock = async (request: BuyStockRequest): Promise<BuyStockResponse> => {
  if (USE_MOCK_DATA) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const total = request.shares * request.price;

    // Check if user has enough cash
    if (mockPortfolio.cash < total) {
      throw new Error('Insufficient funds');
    }

    // Update cash
    mockPortfolio.cash -= total;

    // Find existing position or create new one
    const existingPosition = mockPortfolio.positions.find(p => p.symbol === request.symbol);

    if (existingPosition) {
      // Update existing position
      const totalShares = existingPosition.shares + request.shares;
      const totalCost = existingPosition.avgCost * existingPosition.shares + total;
      existingPosition.avgCost = totalCost / totalShares;
      existingPosition.shares = totalShares;
      existingPosition.currentPrice = request.price;
      existingPosition.totalValue = totalShares * request.price;
      existingPosition.totalGain = existingPosition.totalValue - existingPosition.avgCost * totalShares;
      existingPosition.totalGainPercent = (existingPosition.totalGain / (existingPosition.avgCost * totalShares)) * 100;
    } else {
      // Add new position
      mockPortfolio.positions.push({
        symbol: request.symbol,
        name: request.symbol, // In real app, fetch company name
        shares: request.shares,
        avgCost: request.price,
        currentPrice: request.price,
        totalValue: total,
        totalGain: 0,
        totalGainPercent: 0,
      });
    }

    // Create transaction record
    const transaction: Transaction = {
      id: `txn${Date.now()}`,
      symbol: request.symbol,
      type: 'BUY',
      shares: request.shares,
      price: request.price,
      total,
      timestamp: Date.now(),
      status: 'COMPLETED',
    };

    mockTransactions.unshift(transaction);

    // Update total value
    mockPortfolio.totalValue = mockPortfolio.cash + mockPortfolio.positions.reduce((sum, p) => sum + p.totalValue, 0);

    return {
      success: true,
      message: `Successfully bought ${request.shares} shares of ${request.symbol}`,
      transaction,
      portfolio: {
        ...mockPortfolio,
        transactions: mockTransactions,
      },
    };
  }

  return fetchApi<BuyStockResponse>('/buy', {
    method: 'POST',
    body: JSON.stringify(request),
  });
};

/**
 * Sell stocks
 * POST /api/trading/sell
 *
 * Request Body:
 * {
 *   "userId": "user123",
 *   "symbol": "AAPL",
 *   "shares": 5,
 *   "price": 180.50
 * }
 *
 * Response:
 * {
 *   "success": true,
 *   "message": "Successfully sold 5 shares of AAPL",
 *   "transaction": { ... },
 *   "portfolio": { ... }
 * }
 */
export const sellStock = async (request: SellStockRequest): Promise<SellStockResponse> => {
  if (USE_MOCK_DATA) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 500));

    const position = mockPortfolio.positions.find(p => p.symbol === request.symbol);

    if (!position) {
      throw new Error(`You don't own any shares of ${request.symbol}`);
    }

    if (position.shares < request.shares) {
      throw new Error(`Insufficient shares. You only have ${position.shares} shares of ${request.symbol}`);
    }

    const total = request.shares * request.price;

    // Update cash
    mockPortfolio.cash += total;

    // Update or remove position
    if (position.shares === request.shares) {
      // Remove position completely
      const index = mockPortfolio.positions.indexOf(position);
      mockPortfolio.positions.splice(index, 1);
    } else {
      // Reduce shares
      position.shares -= request.shares;
      position.totalValue = position.shares * request.price;
      position.currentPrice = request.price;
    }

    // Create transaction record
    const transaction: Transaction = {
      id: `txn${Date.now()}`,
      symbol: request.symbol,
      type: 'SELL',
      shares: request.shares,
      price: request.price,
      total,
      timestamp: Date.now(),
      status: 'COMPLETED',
    };

    mockTransactions.unshift(transaction);

    // Update total value
    mockPortfolio.totalValue = mockPortfolio.cash + mockPortfolio.positions.reduce((sum, p) => sum + p.totalValue, 0);

    return {
      success: true,
      message: `Successfully sold ${request.shares} shares of ${request.symbol}`,
      transaction,
      portfolio: {
        ...mockPortfolio,
        transactions: mockTransactions,
      },
    };
  }

  return fetchApi<SellStockResponse>('/sell', {
    method: 'POST',
    body: JSON.stringify(request),
  });
};

/**
 * Get user's portfolio
 * GET /api/trading/portfolio/{userId}
 *
 * Response:
 * {
 *   "userId": "user123",
 *   "cash": 10000.00,
 *   "totalValue": 48234.56,
 *   "todayChange": 1234.78,
 *   "todayChangePercent": 2.63,
 *   "positions": [...]
 * }
 */
export const getPortfolio = async (userId: string): Promise<PortfolioResponse> => {
  if (USE_MOCK_DATA) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300));
    return { ...mockPortfolio };
  }

  return fetchApi<PortfolioResponse>(`/portfolio/${userId}`);
};

/**
 * Get user's balance/buying power
 * GET /api/trading/balance/{userId}
 *
 * Response:
 * {
 *   "userId": "user123",
 *   "cash": 10000.00,
 *   "buyingPower": 10000.00
 * }
 */
export const getBalance = async (userId: string): Promise<BalanceResponse> => {
  if (USE_MOCK_DATA) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200));
    return {
      userId,
      cash: mockPortfolio.cash,
      buyingPower: mockPortfolio.cash,
    };
  }

  return fetchApi<BalanceResponse>(`/balance/${userId}`);
};

/**
 * Get transaction history
 * GET /api/trading/transactions/{userId}
 *
 * Response:
 * [
 *   {
 *     "id": "txn123",
 *     "symbol": "AAPL",
 *     "type": "BUY",
 *     "shares": 10,
 *     "price": 178.23,
 *     "total": 1782.30,
 *     "timestamp": 1701619200000,
 *     "status": "COMPLETED"
 *   },
 *   ...
 * ]
 */
export const getTransactions = async (userId: string): Promise<Transaction[]> => {
  if (USE_MOCK_DATA) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 300));
    return [...mockTransactions];
  }

  return fetchApi<Transaction[]>(`/transactions/${userId}`);
};
