// Stock API Response Types

// Raw response from backend (matches QuoteResponseDTO)
interface QuoteBackendResponse {
  currentPrice: number;
  highPrice: number;
  lowPrice: number;
  openPrice: number;
  previousClosePrice: number;
  timestamp?: number;
}

// Enhanced response with calculated fields
export interface QuoteResponse extends QuoteBackendResponse {
  symbol: string;
  change: number;
  changePercent: number;
  // Aliases for backwards compatibility
  high: number;
  low: number;
  open: number;
  previousClose: number;
}

export interface BasicFinancialsResponse {
  symbol: string;
  metric?: {
    marketCapitalization?: number;
    peRatio?: number;
    eps?: number;
    dividendYield?: number;
    beta?: number;
    week52High?: number;
    week52Low?: number;
    averageVolume?: number;
  };
  series?: {
    annual?: any;
    quarterly?: any;
  };
}

export interface ProfileResponse {
  symbol: string;
  name: string;
  country?: string;
  currency?: string;
  exchange?: string;
  ipo?: string;
  marketCapitalization?: number;
  shareOutstanding?: number;
  logo?: string;
  phone?: string;
  weburl?: string;
  finnhubIndustry?: string;
  description?: string;
}

export interface StatusResponse {
  exchange: string;
  holiday?: string;
  isOpen: boolean;
  session?: string;
  timezone?: string;
  t?: number;
}

export interface RecommendationResponse {
  symbol: string;
  buy: number;
  hold: number;
  sell: number;
  strongBuy: number;
  strongSell: number;
  period: string;
}

export interface NewsResponse {
  category: string;
  datetime: number;
  headline: string;
  id: number;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
}

export interface CompanyNewsResponse {
  category: string;
  datetime: number;
  headline: string;
  id: number;
  image: string;
  related: string;
  source: string;
  summary: string;
  url: string;
}

export interface IpoResponse {
  ipoCalendar: IpoItem[];
  from: string;
  to: string;
}

export interface IpoItem {
  date: string;
  exchange: string;
  name: string;
  numberOfShares: number;
  price: string;
  status: string;
  symbol: string;
  totalSharesValue: number;
}
