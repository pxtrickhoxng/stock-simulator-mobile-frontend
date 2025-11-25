import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  useColorScheme,
  Platform,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Colors } from "@/constants/theme";
import * as stockApi from "@/api/stockApi";
import { NewsResponse, IpoResponse, IpoItem } from "@/types/stock";

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

export default function ActivityScreen() {
  const colorScheme = useColorScheme();
  const [selectedTab, setSelectedTab] = useState<"news" | "ipo">("news");
  const [marketNews, setMarketNews] = useState<NewsResponse[]>([]);
  const [ipoData, setIpoData] = useState<IpoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const isDark = colorScheme === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const fetchActivityData = async () => {
    try {
      // Fetch market news
      const newsData = await stockApi.getMarketNews();
      setMarketNews(newsData.slice(0, 20)); // Get latest 20 news items

      // Fetch IPO data for the next 30 days
      const today = new Date();
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 30);

      const from = today.toISOString().split("T")[0];
      const to = futureDate.toISOString().split("T")[0];

      const ipoResponse = await stockApi.getIpo(from, to);
      setIpoData(ipoResponse.ipoCalendar || []);
    } catch (error) {
      console.error("Failed to fetch activity data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchActivityData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchActivityData();
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffHours < 1) return "Just now";
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatIpoDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const NewsCard = ({ item, index }: { item: NewsResponse; index: number }) => {
    return (
      <AnimatedTouchable
        entering={FadeInDown.delay(index * 50).springify()}
        style={[styles.newsCard, { backgroundColor: colors.card }]}
        onPress={() => {
          if (item.url) {
            Linking.openURL(item.url);
          }
        }}
      >
        <View style={styles.newsHeader}>
          <View style={styles.newsSourceContainer}>
            <Ionicons name="newspaper" size={14} color={Colors.primary} />
            <Text style={[styles.newsSource, { color: colors.text }]}>
              {item.source}
            </Text>
          </View>
          <Text style={[styles.newsTime, { color: colors.secondaryText }]}>
            {formatDate(item.datetime)}
          </Text>
        </View>
        <Text
          style={[styles.newsHeadline, { color: colors.text }]}
          numberOfLines={2}
        >
          {item.headline}
        </Text>
        {item.summary && (
          <Text
            style={[styles.newsSummary, { color: colors.secondaryText }]}
            numberOfLines={2}
          >
            {item.summary}
          </Text>
        )}
        {item.related && (
          <View style={styles.newsTagsContainer}>
            <View
              style={[
                styles.newsTag,
                { backgroundColor: Colors.primary + "15" },
              ]}
            >
              <Text style={[styles.newsTagText, { color: Colors.primary }]}>
                {item.related}
              </Text>
            </View>
            {item.category && (
              <View
                style={[
                  styles.newsTag,
                  { backgroundColor: colors.searchBackground },
                ]}
              >
                <Text
                  style={[styles.newsTagText, { color: colors.secondaryText }]}
                >
                  {item.category}
                </Text>
              </View>
            )}
          </View>
        )}
      </AnimatedTouchable>
    );
  };

  const IpoCard = ({ item, index }: { item: IpoItem; index: number }) => {
    const isPriceRange = item.price.includes("-");

    return (
      <AnimatedTouchable
        entering={FadeInDown.delay(index * 50).springify()}
        style={[styles.ipoCard, { backgroundColor: colors.card }]}
      >
        <View style={styles.ipoHeader}>
          <View style={styles.ipoLeft}>
            <Text style={[styles.ipoSymbol, { color: colors.text }]}>
              {item.symbol || "TBA"}
            </Text>
            <Text
              style={[styles.ipoName, { color: colors.secondaryText }]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
          </View>
          <View style={styles.ipoRight}>
            <View
              style={[
                styles.ipoStatusBadge,
                {
                  backgroundColor:
                    item.status === "priced"
                      ? Colors.green + "15"
                      : Colors.primary + "15",
                },
              ]}
            >
              <Text
                style={[
                  styles.ipoStatusText,
                  {
                    color:
                      item.status === "priced" ? Colors.green : Colors.primary,
                  },
                ]}
              >
                {item.status.toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.ipoDetails}>
          <View style={styles.ipoDetailRow}>
            <Ionicons
              name="calendar-outline"
              size={16}
              color={colors.secondaryText}
            />
            <Text
              style={[styles.ipoDetailText, { color: colors.secondaryText }]}
            >
              {formatIpoDate(item.date)}
            </Text>
          </View>

          <View style={styles.ipoDetailRow}>
            <Ionicons
              name="business-outline"
              size={16}
              color={colors.secondaryText}
            />
            <Text
              style={[styles.ipoDetailText, { color: colors.secondaryText }]}
            >
              {item.exchange}
            </Text>
          </View>
        </View>

        <View style={styles.ipoPriceContainer}>
          <View style={styles.ipoPriceItem}>
            <Text
              style={[styles.ipoPriceLabel, { color: colors.secondaryText }]}
            >
              Price Range
            </Text>
            <Text style={[styles.ipoPriceValue, { color: colors.text }]}>
              ${item.price}
            </Text>
          </View>
          {item.numberOfShares > 0 && (
            <View style={styles.ipoPriceItem}>
              <Text
                style={[styles.ipoPriceLabel, { color: colors.secondaryText }]}
              >
                Shares
              </Text>
              <Text style={[styles.ipoPriceValue, { color: colors.text }]}>
                {(item.numberOfShares / 1000000).toFixed(1)}M
              </Text>
            </View>
          )}
          {item.totalSharesValue > 0 && (
            <View style={styles.ipoPriceItem}>
              <Text
                style={[styles.ipoPriceLabel, { color: colors.secondaryText }]}
              >
                Total Value
              </Text>
              <Text style={[styles.ipoPriceValue, { color: colors.text }]}>
                ${(item.totalSharesValue / 1000000).toFixed(0)}M
              </Text>
            </View>
          )}
        </View>
      </AnimatedTouchable>
    );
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
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Market Activity
        </Text>
      </View>

      {/* Tab Selector */}
      <View
        style={[
          styles.tabContainer,
          { backgroundColor: colors.searchBackground },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === "news" && {
              backgroundColor: colors.card,
            },
          ]}
          onPress={() => setSelectedTab("news")}
        >
          <Ionicons
            name="newspaper"
            size={18}
            color={
              selectedTab === "news" ? Colors.primary : colors.secondaryText
            }
          />
          <Text
            style={[
              styles.tabText,
              {
                color:
                  selectedTab === "news"
                    ? Colors.primary
                    : colors.secondaryText,
              },
            ]}
          >
            Market News
          </Text>
          {marketNews.length > 0 && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor:
                    selectedTab === "news"
                      ? Colors.primary
                      : colors.secondaryText,
                },
              ]}
            >
              <Text style={styles.badgeText}>{marketNews.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            selectedTab === "ipo" && {
              backgroundColor: colors.card,
            },
          ]}
          onPress={() => setSelectedTab("ipo")}
        >
          <Ionicons
            name="rocket"
            size={18}
            color={
              selectedTab === "ipo" ? Colors.primary : colors.secondaryText
            }
          />
          <Text
            style={[
              styles.tabText,
              {
                color:
                  selectedTab === "ipo" ? Colors.primary : colors.secondaryText,
              },
            ]}
          >
            IPO Calendar
          </Text>
          {ipoData.length > 0 && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor:
                    selectedTab === "ipo"
                      ? Colors.primary
                      : colors.secondaryText,
                },
              ]}
            >
              <Text style={styles.badgeText}>{ipoData.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {selectedTab === "news" ? (
          <View style={styles.contentContainer}>
            {marketNews.length > 0 ? (
              marketNews.map((item, index) => (
                <NewsCard key={item.id} item={item} index={index} />
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="newspaper-outline"
                  size={64}
                  color={colors.secondaryText}
                />
                <Text
                  style={[styles.emptyText, { color: colors.secondaryText }]}
                >
                  No market news available
                </Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.contentContainer}>
            {ipoData.length > 0 ? (
              ipoData.map((item, index) => (
                <IpoCard
                  key={`${item.symbol}-${index}`}
                  item={item}
                  index={index}
                />
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons
                  name="rocket-outline"
                  size={64}
                  color={colors.secondaryText}
                />
                <Text
                  style={[styles.emptyText, { color: colors.secondaryText }]}
                >
                  No upcoming IPOs
                </Text>
              </View>
            )}
          </View>
        )}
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  tabContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: "center",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 32,
  },
  contentContainer: {
    gap: 12,
  },
  newsCard: {
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  newsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  newsSourceContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  newsSource: {
    fontSize: 13,
    fontWeight: "600",
  },
  newsTime: {
    fontSize: 12,
  },
  newsHeadline: {
    fontSize: 16,
    fontWeight: "700",
    lineHeight: 22,
  },
  newsSummary: {
    fontSize: 14,
    lineHeight: 20,
  },
  newsTagsContainer: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  newsTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  newsTagText: {
    fontSize: 12,
    fontWeight: "600",
  },
  ipoCard: {
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  ipoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  ipoLeft: {
    flex: 1,
    gap: 4,
  },
  ipoSymbol: {
    fontSize: 18,
    fontWeight: "700",
  },
  ipoName: {
    fontSize: 14,
  },
  ipoRight: {},
  ipoStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  ipoStatusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  ipoDetails: {
    flexDirection: "row",
    gap: 16,
  },
  ipoDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  ipoDetailText: {
    fontSize: 13,
  },
  ipoPriceContainer: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.05)",
  },
  ipoPriceItem: {
    flex: 1,
    gap: 4,
  },
  ipoPriceLabel: {
    fontSize: 11,
    textTransform: "uppercase",
    fontWeight: "600",
  },
  ipoPriceValue: {
    fontSize: 15,
    fontWeight: "700",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
    gap: 12,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "500",
  },
});
