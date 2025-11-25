import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  useColorScheme,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Linking,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Colors } from "@/constants/theme";
import * as stockApi from "@/api/stockApi";
import { QuoteResponse, NewsResponse, StatusResponse } from "@/types/stock";

// Major market indices to track
const MARKET_INDICES = ["^GSPC", "^DJI", "^IXIC"]; // S&P 500, Dow Jones, NASDAQ
const WATCHLIST_SYMBOLS = [
  "AAPL",
  "MSFT",
  "GOOGL",
  "AMZN",
  "TSLA",
  "NVDA",
  "META",
  "AMD",
];

const MARKET_INDEX_NAMES: Record<string, string> = {
  "^GSPC": "S&P 500",
  "^DJI": "Dow Jones",
  "^IXIC": "NASDAQ",
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export default function MarketsScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [marketIndices, setMarketIndices] = useState<QuoteResponse[]>([]);
  const [watchlistStocks, setWatchlistStocks] = useState<QuoteResponse[]>([]);
  const [marketNews, setMarketNews] = useState<NewsResponse[]>([]);
  const [marketStatus, setMarketStatus] = useState<StatusResponse | null>(null);
  const [searchResults, setSearchResults] = useState<QuoteResponse[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isDark = colorScheme === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const fetchMarketData = async () => {
    try {
      // Fetch market indices
      const indicesData = await stockApi.getMultipleQuotes(MARKET_INDICES);
      setMarketIndices(indicesData);

      // Fetch watchlist stocks
      const stocksData = await stockApi.getMultipleQuotes(WATCHLIST_SYMBOLS);
      setWatchlistStocks(stocksData);

      // Fetch market news
      const newsData = await stockApi.getMarketNews();
      setMarketNews(newsData.slice(0, 10)); // Get latest 10 news items

      // Fetch market status for US exchanges
      try {
        const statusData = await stockApi.getStatus("US");
        setMarketStatus(statusData);
      } catch (error) {
        console.error("Failed to fetch market status:", error);
      }
    } catch (error) {
      console.error("Failed to fetch market data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMarketData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchMarketData();
  };

  // Sort stocks by performance
  const topGainers = [...watchlistStocks]
    .filter((stock) => stock.changePercent > 0)
    .sort((a, b) => b.changePercent - a.changePercent)
    .slice(0, 5);

  const topLosers = [...watchlistStocks]
    .filter((stock) => stock.changePercent < 0)
    .sort((a, b) => a.changePercent - b.changePercent)
    .slice(0, 5);

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    if (query.trim().length === 0) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    if (query.trim().length < 1) return;

    setIsSearching(true);

    try {
      // Try to fetch the stock quote
      const result = await stockApi.getQuote(query.toUpperCase());
      setSearchResults([result]);
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const MiniSparkline = ({ isPositive }: { isPositive: boolean }) => {
    // Generate simple sparkline data
    const points = Array.from({ length: 12 }, (_, i) => {
      const trend = isPositive ? i * 0.5 : -i * 0.5;
      const noise = Math.random() * 3 - 1.5;
      return 50 + trend + noise;
    });

    const max = Math.max(...points);
    const min = Math.min(...points);
    const range = max - min;

    return (
      <View style={styles.sparklineContainer}>
        {points.map((point, index) => {
          const height = ((point - min) / range) * 20;
          return (
            <View
              key={index}
              style={[
                styles.sparklineBar,
                {
                  height: Math.max(height, 2),
                  backgroundColor: isPositive ? Colors.green : Colors.red,
                  opacity: 0.6,
                },
              ]}
            />
          );
        })}
      </View>
    );
  };

  const IndexCard = ({
    item,
    index,
  }: {
    item: QuoteResponse;
    index: number;
  }) => {
    // Handle missing data gracefully
    const change = item.change || 0;
    const changePercent = item.changePercent || 0;
    const currentPrice = item.currentPrice || 0;

    const isPositive = change > 0;
    const indexName = MARKET_INDEX_NAMES[item.symbol] || item.symbol;

    return (
      <AnimatedPressable
        entering={FadeInDown.delay(index * 100).springify()}
        style={({ pressed }) => [
          styles.indexCard,
          { backgroundColor: colors.card },
          Platform.select({
            ios: {
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: isDark ? 0.3 : 0.1,
              shadowRadius: 8,
            },
            android: {
              elevation: 4,
            },
          }),
          pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
        ]}
        onPress={() => router.push(`/stock/${item.symbol}`)}
      >
        <View style={styles.indexCardHeader}>
          <Text style={[styles.indexName, { color: colors.text }]}>
            {indexName}
          </Text>
          <MiniSparkline isPositive={isPositive} />
        </View>
        <Text style={[styles.indexValue, { color: colors.text }]}>
          {currentPrice.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
        <View style={styles.indexChangeRow}>
          <Ionicons
            name={isPositive ? "trending-up" : "trending-down"}
            size={14}
            color={isPositive ? Colors.green : Colors.red}
          />
          <Text
            style={[
              styles.indexChange,
              { color: isPositive ? Colors.green : Colors.red },
            ]}
          >
            {isPositive ? "+" : ""}
            {change.toFixed(2)} ({isPositive ? "+" : ""}
            {changePercent.toFixed(2)}%)
          </Text>
        </View>
      </AnimatedPressable>
    );
  };

  const StockListItem = ({
    item,
    index,
  }: {
    item: QuoteResponse;
    index: number;
  }) => {
    // Handle missing data gracefully
    const changePercent = item.changePercent || 0;
    const currentPrice = item.currentPrice || 0;

    const isPositive = changePercent > 0;

    return (
      <AnimatedPressable
        entering={FadeInDown.delay(index * 50).springify()}
        style={({ pressed }) => [
          styles.stockListItem,
          { backgroundColor: colors.card },
          pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
        ]}
        onPress={() => router.push(`/stock/${item.symbol}`)}
      >
        <View style={styles.stockListItemContent}>
          <View style={styles.stockListItemLeft}>
            <Text style={[styles.stockSymbol, { color: colors.text }]}>
              {item.symbol}
            </Text>
            <Text
              style={[styles.stockName, { color: colors.secondaryText }]}
              numberOfLines={1}
            >
              {item.symbol}
            </Text>
          </View>
          <View style={styles.stockListItemRight}>
            <Text style={[styles.stockPrice, { color: colors.text }]}>
              $
              {currentPrice.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <View
              style={[
                styles.changeChip,
                {
                  backgroundColor: isPositive
                    ? Colors.green + "15"
                    : Colors.red + "15",
                },
              ]}
            >
              <Text
                style={[
                  styles.changeChipText,
                  { color: isPositive ? Colors.green : Colors.red },
                ]}
              >
                {isPositive ? "+" : ""}
                {changePercent.toFixed(2)}%
              </Text>
            </View>
          </View>
        </View>
      </AnimatedPressable>
    );
  };

  const NewsCard = ({ item, index }: { item: NewsResponse; index: number }) => {
    const date = new Date(item.datetime * 1000);
    const timeAgo = getTimeAgo(date);

    const handlePress = async () => {
      if (item.url) {
        try {
          const supported = await Linking.canOpenURL(item.url);
          if (supported) {
            await Linking.openURL(item.url);
          } else {
            Alert.alert("Error", "Cannot open this URL");
          }
        } catch (error) {
          console.error("Error opening URL:", error);
          Alert.alert("Error", "Failed to open article");
        }
      }
    };

    return (
      <AnimatedPressable
        entering={FadeInDown.delay(index * 50).springify()}
        style={({ pressed }) => [
          styles.newsCard,
          { backgroundColor: colors.card },
          pressed && { transform: [{ scale: 0.98 }], opacity: 0.8 },
        ]}
        onPress={handlePress}
      >
        <View style={styles.newsContent}>
          <View style={styles.newsTextContainer}>
            <Text
              style={[styles.newsHeadline, { color: colors.text }]}
              numberOfLines={2}
            >
              {item.headline}
            </Text>
            <View style={styles.newsMetadata}>
              <Text
                style={[styles.newsSource, { color: colors.secondaryText }]}
              >
                {item.source}
              </Text>
              <Text style={[styles.newsDot, { color: colors.secondaryText }]}>
                •
              </Text>
              <Text style={[styles.newsTime, { color: colors.secondaryText }]}>
                {timeAgo}
              </Text>
            </View>
          </View>
          {item.image && (
            <View style={styles.newsImagePlaceholder}>
              <Ionicons
                name="newspaper-outline"
                size={24}
                color={colors.secondaryText}
              />
            </View>
          )}
        </View>
      </AnimatedPressable>
    );
  };

  const getTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  if (loading) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Markets
            </Text>
            {marketStatus && (
              <View style={styles.marketStatusContainer}>
                <View
                  style={[
                    styles.marketStatusDot,
                    {
                      backgroundColor: marketStatus.isOpen
                        ? Colors.green
                        : Colors.red,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.marketStatusText,
                    { color: colors.secondaryText },
                  ]}
                >
                  {marketStatus.isOpen ? "Market Open" : "Market Closed"}
                  {marketStatus.session && ` • ${marketStatus.session}`}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Search Bar */}
        <View
          style={[
            styles.searchContainer,
            { backgroundColor: colors.searchBackground },
          ]}
        >
          <Ionicons name="search" size={20} color={colors.secondaryText} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search stocks by symbol (e.g., AAPL)..."
            placeholderTextColor={colors.secondaryText}
            value={searchQuery}
            onChangeText={handleSearch}
            autoCapitalize="characters"
            onSubmitEditing={() => {
              if (searchQuery.trim() && searchResults.length > 0) {
                router.push(`/stock/${searchQuery.toUpperCase()}`);
                setSearchQuery("");
                setSearchResults([]);
              }
            }}
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => {
                setSearchQuery("");
                setSearchResults([]);
              }}
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={colors.secondaryText}
              />
            </Pressable>
          )}
        </View>

        {/* Search Results */}
        {searchQuery.length > 0 && (
          <View style={styles.section}>
            {isSearching ? (
              <View style={styles.searchLoadingContainer}>
                <ActivityIndicator size="small" color={Colors.primary} />
                <Text
                  style={[
                    styles.searchLoadingText,
                    { color: colors.secondaryText },
                  ]}
                >
                  Searching for {searchQuery}...
                </Text>
              </View>
            ) : searchResults.length > 0 ? (
              <View>
                <View style={styles.sectionHeaderSolo}>
                  <Text style={[styles.sectionTitle, { color: colors.text }]}>
                    Search Results
                  </Text>
                </View>
                <View style={styles.stockListContainer}>
                  {searchResults.map((item, index) => (
                    <StockListItem
                      key={`search-${item.symbol}-${index}`}
                      item={item}
                      index={index}
                    />
                  ))}
                </View>
              </View>
            ) : searchQuery.trim().length > 0 ? (
              <View style={styles.searchEmptyContainer}>
                <Ionicons
                  name="search-outline"
                  size={48}
                  color={colors.secondaryText}
                />
                <Text
                  style={[
                    styles.searchEmptyText,
                    { color: colors.secondaryText },
                  ]}
                >
                  No results for "{searchQuery}"
                </Text>
                <Text
                  style={[
                    styles.searchEmptySubtext,
                    { color: colors.secondaryText },
                  ]}
                >
                  Try searching with a valid stock symbol
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {/* Market Indices */}
        <View style={styles.section}>
          <View style={styles.sectionHeaderSolo}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Market Indices
            </Text>
          </View>
          <View style={styles.indicesGrid}>
            {marketIndices.map((item, index) => (
              <IndexCard
                key={`index-${item.symbol}-${index}`}
                item={item}
                index={index}
              />
            ))}
          </View>
        </View>

        {/* Top Gainers */}
        {topGainers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Top Gainers
              </Text>
              <Ionicons name="trending-up" size={20} color={Colors.green} />
            </View>
            <View style={styles.stockListContainer}>
              {topGainers.map((item, index) => (
                <StockListItem
                  key={`gainer-${item.symbol}-${index}`}
                  item={item}
                  index={index}
                />
              ))}
            </View>
          </View>
        )}

        {/* Top Losers */}
        {topLosers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Top Losers
              </Text>
              <Ionicons name="trending-down" size={20} color={Colors.red} />
            </View>
            <View style={styles.stockListContainer}>
              {topLosers.map((item, index) => (
                <StockListItem
                  key={`loser-${item.symbol}-${index}`}
                  item={item}
                  index={index}
                />
              ))}
            </View>
          </View>
        )}

        {/* Market News */}
        <View style={[styles.section, { marginBottom: 32 }]}>
          <View style={styles.sectionHeaderSolo}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Market News
            </Text>
          </View>
          <View style={styles.newsListContainer}>
            {marketNews.map((item, index) => (
              <NewsCard
                key={`news-${item.id || index}`}
                item={item}
                index={index}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  marketStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  marketStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  marketStatusText: {
    fontSize: 14,
    fontWeight: "500",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 20,
    marginBottom: 24,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 4,
  },
  searchLoadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 32,
    gap: 12,
  },
  searchLoadingText: {
    fontSize: 14,
    fontWeight: "500",
  },
  searchEmptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  searchEmptyText: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 16,
    marginBottom: 8,
  },
  searchEmptySubtext: {
    fontSize: 14,
    textAlign: "center",
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionHeaderSolo: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
  },
  indicesGrid: {
    paddingHorizontal: 20,
    gap: 12,
  },
  stockListContainer: {
    paddingHorizontal: 20,
    gap: 8,
  },
  newsListContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  indexCard: {
    padding: 16,
    borderRadius: 16,
  },
  indexCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  indexName: {
    fontSize: 14,
    fontWeight: "600",
    opacity: 0.7,
  },
  indexValue: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 4,
  },
  indexChangeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  indexChange: {
    fontSize: 13,
    fontWeight: "600",
  },
  sparklineContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
    height: 20,
  },
  sparklineBar: {
    width: 3,
    borderRadius: 1.5,
  },
  stockListItem: {
    padding: 16,
    borderRadius: 12,
  },
  stockListItemContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stockListItemLeft: {
    flex: 1,
    justifyContent: "center",
    paddingRight: 12,
  },
  stockSymbol: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 4,
  },
  stockName: {
    fontSize: 13,
  },
  stockListItemRight: {
    alignItems: "flex-end",
    justifyContent: "center",
  },
  stockPrice: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 6,
  },
  changeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  changeChipText: {
    fontSize: 13,
    fontWeight: "700",
  },
  newsCard: {
    padding: 16,
    borderRadius: 12,
  },
  newsContent: {
    flexDirection: "row",
    gap: 12,
  },
  newsTextContainer: {
    flex: 1,
  },
  newsHeadline: {
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 20,
    marginBottom: 8,
  },
  newsMetadata: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  newsSource: {
    fontSize: 12,
    fontWeight: "500",
  },
  newsDot: {
    fontSize: 12,
  },
  newsTime: {
    fontSize: 12,
  },
  newsImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: "#E5E7EB",
    justifyContent: "center",
    alignItems: "center",
  },
});
