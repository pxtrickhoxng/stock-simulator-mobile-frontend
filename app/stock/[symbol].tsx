import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  Dimensions,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Image,
} from "react-native";
import { useLocalSearchParams, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Colors } from "@/constants/theme";
import * as stockApi from "@/api/stockApi";
import {
  QuoteResponse,
  ProfileResponse,
  BasicFinancialsResponse,
  RecommendationResponse,
  CompanyNewsResponse,
} from "@/types/stock";

const { width } = Dimensions.get("window");

export default function StockDetailScreen() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const colorScheme = useColorScheme();
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [financials, setFinancials] = useState<BasicFinancialsResponse | null>(
    null
  );
  const [recommendations, setRecommendations] = useState<
    RecommendationResponse[]
  >([]);
  const [news, setNews] = useState<CompanyNewsResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isDark = colorScheme === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const fetchStockData = async () => {
    if (!symbol) return;

    try {
      // Fetch all stock data in parallel
      const [quoteData, profileData, financialsData] = await Promise.all([
        stockApi.getQuote(symbol),
        stockApi.getProfile(symbol),
        stockApi.getBasicFinancials(symbol),
      ]);

      setQuote(quoteData);
      setProfile(profileData);
      setFinancials(financialsData);

      // Fetch recommendations and news (optional, can fail gracefully)
      try {
        const recommendationsData = await stockApi.getRecommendation(symbol);
        setRecommendations(recommendationsData);
      } catch (error) {
        console.error("Failed to fetch recommendations:", error);
      }

      // Fetch last 30 days of news
      try {
        const to = new Date();
        const from = new Date();
        from.setDate(from.getDate() - 30);
        const newsData = await stockApi.getCompanyNews(
          symbol,
          from.toISOString().split("T")[0],
          to.toISOString().split("T")[0]
        );
        setNews(newsData.slice(0, 10));
      } catch (error) {
        console.error("Failed to fetch news:", error);
      }
    } catch (error) {
      console.error("Failed to fetch stock data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchStockData();
  }, [symbol]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchStockData();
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

  if (!quote || !profile) {
    return (
      <View
        style={[
          styles.container,
          styles.centered,
          { backgroundColor: colors.background },
        ]}
      >
        <Ionicons name="alert-circle" size={48} color={colors.secondaryText} />
        <Text style={[styles.errorText, { color: colors.secondaryText }]}>
          Failed to load stock data
        </Text>
        <TouchableOpacity
          style={[styles.retryButton, { backgroundColor: Colors.primary }]}
          onPress={fetchStockData}
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const isPositive = quote.change > 0;
  const latestRecommendation = recommendations[0];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.background }]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerSymbol, { color: colors.text }]}>
            {symbol}
          </Text>
        </View>
        <TouchableOpacity style={styles.favoriteButton}>
          <Ionicons name="star-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Company Info */}
        <Animated.View
          entering={FadeInDown.delay(100).springify()}
          style={styles.companySection}
        >
          <View style={styles.companyHeader}>
            <View style={styles.logoContainer}>
              {profile.logo ? (
                <Image
                  source={{ uri: profile.logo }}
                  style={styles.logo}
                  resizeMode="contain"
                />
              ) : (
                <View style={styles.logoPlaceholder}>
                  <Ionicons
                    name="business"
                    size={32}
                    color={colors.secondaryText}
                  />
                </View>
              )}
            </View>
            <View style={styles.companyInfo}>
              <Text style={[styles.companyName, { color: colors.text }]}>
                {profile.name}
              </Text>
              <Text
                style={[styles.companyMeta, { color: colors.secondaryText }]}
              >
                {profile.exchange} • {profile.currency}
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* Price Section */}
        <Animated.View
          entering={FadeInDown.delay(200).springify()}
          style={styles.priceSection}
        >
          <Text style={[styles.currentPrice, { color: colors.text }]}>
            $
            {quote.currentPrice.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <View style={styles.changeContainer}>
            <Ionicons
              name={isPositive ? "trending-up" : "trending-down"}
              size={20}
              color={isPositive ? Colors.green : Colors.red}
            />
            <Text
              style={[
                styles.changeText,
                { color: isPositive ? Colors.green : Colors.red },
              ]}
            >
              {isPositive ? "+" : ""}
              {quote.change.toFixed(2)} ({isPositive ? "+" : ""}
              {quote.changePercent.toFixed(2)}%)
            </Text>
          </View>
        </Animated.View>

        {/* Stats Grid */}
        <Animated.View
          entering={FadeInDown.delay(300).springify()}
          style={[styles.statsCard, { backgroundColor: colors.card }]}
        >
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Key Statistics
          </Text>
          <View style={styles.statsGrid}>
            <StatItem
              label="Open"
              value={`$${quote.open.toFixed(2)}`}
              colors={colors}
            />
            <StatItem
              label="High"
              value={`$${quote.high.toFixed(2)}`}
              colors={colors}
            />
            <StatItem
              label="Low"
              value={`$${quote.low.toFixed(2)}`}
              colors={colors}
            />
            <StatItem
              label="Prev Close"
              value={`$${quote.previousClose.toFixed(2)}`}
              colors={colors}
            />
            {financials?.metric?.marketCapitalization && (
              <StatItem
                label="Market Cap"
                value={formatMarketCap(financials.metric.marketCapitalization)}
                colors={colors}
              />
            )}
            {financials?.metric?.peRatio && (
              <StatItem
                label="P/E Ratio"
                value={financials.metric.peRatio.toFixed(2)}
                colors={colors}
              />
            )}
            {financials?.metric?.week52High && (
              <StatItem
                label="52W High"
                value={`$${financials.metric.week52High.toFixed(2)}`}
                colors={colors}
              />
            )}
            {financials?.metric?.week52Low && (
              <StatItem
                label="52W Low"
                value={`$${financials.metric.week52Low.toFixed(2)}`}
                colors={colors}
              />
            )}
          </View>
        </Animated.View>

        {/* Analyst Recommendations */}
        {latestRecommendation && (
          <Animated.View
            entering={FadeInDown.delay(400).springify()}
            style={[
              styles.recommendationCard,
              { backgroundColor: colors.card },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Analyst Recommendations
            </Text>
            <View style={styles.recommendationBars}>
              <RecommendationBar
                label="Strong Buy"
                count={latestRecommendation.strongBuy}
                color={Colors.green}
                total={
                  latestRecommendation.strongBuy +
                  latestRecommendation.buy +
                  latestRecommendation.hold +
                  latestRecommendation.sell +
                  latestRecommendation.strongSell
                }
                colors={colors}
              />
              <RecommendationBar
                label="Buy"
                count={latestRecommendation.buy}
                color="#4CAF50"
                total={
                  latestRecommendation.strongBuy +
                  latestRecommendation.buy +
                  latestRecommendation.hold +
                  latestRecommendation.sell +
                  latestRecommendation.strongSell
                }
                colors={colors}
              />
              <RecommendationBar
                label="Hold"
                count={latestRecommendation.hold}
                color="#FFC107"
                total={
                  latestRecommendation.strongBuy +
                  latestRecommendation.buy +
                  latestRecommendation.hold +
                  latestRecommendation.sell +
                  latestRecommendation.strongSell
                }
                colors={colors}
              />
              <RecommendationBar
                label="Sell"
                count={latestRecommendation.sell}
                color="#FF9800"
                total={
                  latestRecommendation.strongBuy +
                  latestRecommendation.buy +
                  latestRecommendation.hold +
                  latestRecommendation.sell +
                  latestRecommendation.strongSell
                }
                colors={colors}
              />
              <RecommendationBar
                label="Strong Sell"
                count={latestRecommendation.strongSell}
                color={Colors.red}
                total={
                  latestRecommendation.strongBuy +
                  latestRecommendation.buy +
                  latestRecommendation.hold +
                  latestRecommendation.sell +
                  latestRecommendation.strongSell
                }
                colors={colors}
              />
            </View>
          </Animated.View>
        )}

        {/* About Section */}
        {profile.description && (
          <Animated.View
            entering={FadeInDown.delay(500).springify()}
            style={[styles.aboutCard, { backgroundColor: colors.card }]}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              About {profile.name}
            </Text>
            <Text
              style={[styles.aboutText, { color: colors.secondaryText }]}
              numberOfLines={4}
            >
              {profile.description}
            </Text>
            {profile.weburl && (
              <TouchableOpacity style={styles.websiteButton}>
                <Text style={[styles.websiteText, { color: Colors.primary }]}>
                  Visit Website
                </Text>
                <Ionicons
                  name="open-outline"
                  size={16}
                  color={Colors.primary}
                />
              </TouchableOpacity>
            )}
          </Animated.View>
        )}

        {/* Company News */}
        {news.length > 0 && (
          <Animated.View
            entering={FadeInDown.delay(600).springify()}
            style={styles.newsSection}
          >
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Recent News
            </Text>
            {news.map((item, index) => (
              <NewsCard key={item.id} item={item} colors={colors} />
            ))}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const StatItem = ({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: any;
}) => (
  <View style={styles.statItem}>
    <Text style={[styles.statLabel, { color: colors.secondaryText }]}>
      {label}
    </Text>
    <Text style={[styles.statValue, { color: colors.text }]}>{value}</Text>
  </View>
);

const RecommendationBar = ({
  label,
  count,
  color,
  total,
  colors,
}: {
  label: string;
  count: number;
  color: string;
  total: number;
  colors: any;
}) => {
  const percentage = total > 0 ? (count / total) * 100 : 0;

  return (
    <View style={styles.recommendationBarContainer}>
      <View style={styles.recommendationBarHeader}>
        <Text style={[styles.recommendationLabel, { color: colors.text }]}>
          {label}
        </Text>
        <Text style={[styles.recommendationCount, { color: colors.text }]}>
          {count}
        </Text>
      </View>
      <View
        style={[
          styles.recommendationBarTrack,
          { backgroundColor: colors.searchBackground },
        ]}
      >
        <View
          style={[
            styles.recommendationBarFill,
            { width: `${percentage}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
};

const NewsCard = ({
  item,
  colors,
}: {
  item: CompanyNewsResponse;
  colors: any;
}) => {
  const date = new Date(item.datetime * 1000);
  const timeAgo = getTimeAgo(date);

  return (
    <TouchableOpacity
      style={[styles.newsCard, { backgroundColor: colors.card }]}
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
            <Text style={[styles.newsSource, { color: colors.secondaryText }]}>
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
    </TouchableOpacity>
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

const formatMarketCap = (value: number): string => {
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  return `$${value.toLocaleString()}`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(0,0,0,0.05)",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerSymbol: {
    fontSize: 18,
    fontWeight: "700",
  },
  favoriteButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  companySection: {
    marginBottom: 24,
  },
  companyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  logoContainer: {
    width: 60,
    height: 60,
    borderRadius: 12,
    overflow: "hidden",
  },
  logo: {
    width: 60,
    height: 60,
  },
  logoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 4,
  },
  companyMeta: {
    fontSize: 14,
  },
  priceSection: {
    marginBottom: 24,
  },
  currentPrice: {
    fontSize: 48,
    fontWeight: "700",
    marginBottom: 8,
  },
  changeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  changeText: {
    fontSize: 18,
    fontWeight: "600",
  },
  statsCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 16,
  },
  statItem: {
    width: "47%",
  },
  statLabel: {
    fontSize: 13,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: "700",
  },
  recommendationCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  recommendationBars: {
    gap: 12,
  },
  recommendationBarContainer: {
    gap: 6,
  },
  recommendationBarHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  recommendationLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  recommendationCount: {
    fontSize: 14,
    fontWeight: "600",
  },
  recommendationBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  recommendationBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  aboutCard: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 16,
  },
  aboutText: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  websiteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  websiteText: {
    fontSize: 14,
    fontWeight: "600",
  },
  newsSection: {
    marginBottom: 16,
  },
  newsCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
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
  errorText: {
    fontSize: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  retryButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
});
