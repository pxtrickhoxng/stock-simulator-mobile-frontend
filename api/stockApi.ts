import {
  QuoteResponse,
  BasicFinancialsResponse,
  ProfileResponse,
  StatusResponse,
  RecommendationResponse,
  NewsResponse,
  CompanyNewsResponse,
  IpoResponse,
} from "@/types/stock";

const API_BASE_URL = "http://192.168.68.51:8080/api/stock";

const fetchApi = async <T>(endpoint: string): Promise<T> => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`);

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Failed to fetch ${endpoint}:`, error);
    throw error;
  }
};

export const getQuote = async (symbol: string): Promise<QuoteResponse> => {
  // URL encode the symbol to handle special characters like ^ in ^GSPC
  const encodedSymbol = encodeURIComponent(symbol);

  const data = await fetchApi<{
    c: number; // currentPrice
    h: number; // highPrice
    l: number; // lowPrice
    o: number; // openPrice
    pc: number; // previousClosePrice
    t?: number; // timestamp
  }>(`/quote/${encodedSymbol}`);

  // Calculate change and changePercent
  const change = data.c - data.pc;
  const changePercent = (change / data.pc) * 100;

  // Map to full field names and add calculated fields
  return {
    symbol,
    currentPrice: data.c,
    highPrice: data.h,
    lowPrice: data.l,
    openPrice: data.o,
    previousClosePrice: data.pc,
    timestamp: data.t,
    change,
    changePercent,
    high: data.h,
    low: data.l,
    open: data.o,
    previousClose: data.pc,
  };
};

export const getBasicFinancials = async (
  symbol: string
): Promise<BasicFinancialsResponse> => {
  return fetchApi<BasicFinancialsResponse>(`/basic-financials/${symbol}`);
};

export const getProfile = async (symbol: string): Promise<ProfileResponse> => {
  return fetchApi<ProfileResponse>(`/profile/${symbol}`);
};

export const getStatus = async (exchange: string): Promise<StatusResponse> => {
  return fetchApi<StatusResponse>(`/status/${exchange}`);
};

export const getRecommendation = async (
  symbol: string
): Promise<RecommendationResponse[]> => {
  return fetchApi<RecommendationResponse[]>(`/recommendation/${symbol}`);
};

export const getMarketNews = async (
  category?: string
): Promise<NewsResponse[]> => {
  const endpoint = category
    ? `/market-news?category=${category}`
    : "/market-news";
  return fetchApi<NewsResponse[]>(endpoint);
};

export const getCompanyNews = async (
  symbol: string,
  from: string,
  to: string
): Promise<CompanyNewsResponse[]> => {
  return fetchApi<CompanyNewsResponse[]>(
    `/company-news/${symbol}/${from}/${to}`
  );
};

export const getIpo = async (
  from: string,
  to: string
): Promise<IpoResponse> => {
  return fetchApi<IpoResponse>(`/ipo/${from}/${to}`);
};

// Batch fetch quotes for multiple symbols
export const getMultipleQuotes = async (
  symbols: string[]
): Promise<QuoteResponse[]> => {
  const promises = symbols.map((symbol) => getQuote(symbol));
  return Promise.all(promises);
};
