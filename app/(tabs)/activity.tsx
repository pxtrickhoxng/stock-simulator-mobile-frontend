import React, { useState } from "react";
import {
  StyleSheet,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  useColorScheme,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import Animated, { FadeInDown } from "react-native-reanimated";
import { Colors } from "@/constants/theme";

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

// Mock trading history data
const MOCK_TRANSACTIONS = [
  {
    id: "1",
    type: "buy" as const,
    symbol: "AAPL",
    name: "Apple Inc.",
    shares: 10,
    price: 178.23,
    total: 1782.3,
    timestamp: new Date("2024-12-01T10:30:00").getTime(),
    status: "completed" as const,
  },
  {
    id: "2",
    type: "sell" as const,
    symbol: "TSLA",
    name: "Tesla, Inc.",
    shares: 5,
    price: 242.84,
    total: 1214.2,
    timestamp: new Date("2024-11-30T14:15:00").getTime(),
    status: "completed" as const,
  },
  {
    id: "3",
    type: "buy" as const,
    symbol: "NVDA",
    name: "NVIDIA Corp.",
    shares: 8,
    price: 495.22,
    total: 3961.76,
    timestamp: new Date("2024-11-29T09:45:00").getTime(),
    status: "completed" as const,
  },
  {
    id: "4",
    type: "buy" as const,
    symbol: "MSFT",
    name: "Microsoft Corp.",
    shares: 15,
    price: 378.91,
    total: 5683.65,
    timestamp: new Date("2024-11-28T11:20:00").getTime(),
    status: "completed" as const,
  },
  {
    id: "5",
    type: "sell" as const,
    symbol: "GOOGL",
    name: "Alphabet Inc.",
    shares: 12,
    price: 141.8,
    total: 1701.6,
    timestamp: new Date("2024-11-27T16:30:00").getTime(),
    status: "completed" as const,
  },
  {
    id: "6",
    type: "buy" as const,
    symbol: "META",
    name: "Meta Platforms",
    shares: 7,
    price: 478.32,
    total: 3348.24,
    timestamp: new Date("2024-11-26T13:10:00").getTime(),
    status: "completed" as const,
  },
  {
    id: "7",
    type: "buy" as const,
    symbol: "AMZN",
    name: "Amazon.com Inc.",
    shares: 20,
    price: 175.43,
    total: 3508.6,
    timestamp: new Date("2024-11-25T10:00:00").getTime(),
    status: "completed" as const,
  },
];

export default function ActivityScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const [selectedFilter, setSelectedFilter] = useState<"all" | "buy" | "sell">(
    "all"
  );
  const [transactions] = useState(MOCK_TRANSACTIONS);
  const [refreshing, setRefreshing] = useState(false);

  const isDark = colorScheme === "dark";
  const colors = isDark ? Colors.dark : Colors.light;

  const onRefresh = () => {
    setRefreshing(true);
    // Simulate refresh
    setTimeout(() => {
      setRefreshing(false);
    }, 1000);
  };

  // Filter transactions
  const filteredTransactions = transactions.filter((transaction) => {
    if (selectedFilter === "all") return true;
    return transaction.type === selectedFilter;
  });

  const formatDateTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffHours < 24) {
      return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });
    }
    if (diffDays < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    }
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const TransactionCard = ({
    item,
    index,
  }: {
    item: (typeof MOCK_TRANSACTIONS)[0];
    index: number;
  }) => {
    const isBuy = item.type === "buy";

    return (
      <AnimatedTouchable
        entering={FadeInDown.delay(index * 50).springify()}
        style={[styles.transactionCard, { backgroundColor: colors.card }]}
        onPress={() => router.push(`/stock/${item.symbol}`)}
      >
        <View style={styles.transactionLeft}>
          <View
            style={[
              styles.transactionIcon,
              {
                backgroundColor: isBuy
                  ? Colors.green + "15"
                  : Colors.red + "15",
              },
            ]}
          >
            <Ionicons
              name={isBuy ? "arrow-down" : "arrow-up"}
              size={20}
              color={isBuy ? Colors.green : Colors.red}
            />
          </View>
          <View style={styles.transactionInfo}>
            <View style={styles.transactionHeader}>
              <Text style={[styles.transactionType, { color: colors.text }]}>
                {isBuy ? "Bought" : "Sold"}
              </Text>
              <Text
                style={[
                  styles.transactionSymbol,
                  { color: isBuy ? Colors.green : Colors.red },
                ]}
              >
                {item.symbol}
              </Text>
            </View>
            <Text
              style={[styles.transactionName, { color: colors.secondaryText }]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            <Text
              style={[
                styles.transactionDetails,
                { color: colors.secondaryText },
              ]}
            >
              {item.shares} {item.shares === 1 ? "share" : "shares"} @ $
              {item.price.toFixed(2)}
            </Text>
          </View>
        </View>

        <View style={styles.transactionRight}>
          <Text style={[styles.transactionTotal, { color: colors.text }]}>
            {isBuy ? "-" : "+"}$
            {item.total.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <Text
            style={[styles.transactionTime, { color: colors.secondaryText }]}
          >
            {formatDateTime(item.timestamp)}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: colors.searchBackground },
            ]}
          >
            <View
              style={[styles.statusDot, { backgroundColor: Colors.green }]}
            />
            <Text style={[styles.statusText, { color: colors.secondaryText }]}>
              {item.status}
            </Text>
          </View>
        </View>
      </AnimatedTouchable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Activity
        </Text>
        <Text style={[styles.headerSubtitle, { color: colors.secondaryText }]}>
          Your trading history
        </Text>
      </View>

      {/* Filter Tabs */}
      <View
        style={[
          styles.filterContainer,
          { backgroundColor: colors.searchBackground },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.filterTab,
            selectedFilter === "all" && {
              backgroundColor: colors.card,
            },
          ]}
          onPress={() => setSelectedFilter("all")}
        >
          <Text
            style={[
              styles.filterText,
              {
                color:
                  selectedFilter === "all"
                    ? Colors.primary
                    : colors.secondaryText,
                fontWeight: selectedFilter === "all" ? "700" : "500",
              },
            ]}
          >
            All
          </Text>
          <View
            style={[
              styles.filterBadge,
              {
                backgroundColor:
                  selectedFilter === "all"
                    ? Colors.primary
                    : colors.secondaryText,
              },
            ]}
          >
            <Text style={styles.filterBadgeText}>{transactions.length}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterTab,
            selectedFilter === "buy" && {
              backgroundColor: colors.card,
            },
          ]}
          onPress={() => setSelectedFilter("buy")}
        >
          <Ionicons
            name="arrow-down"
            size={16}
            color={
              selectedFilter === "buy" ? Colors.green : colors.secondaryText
            }
          />
          <Text
            style={[
              styles.filterText,
              {
                color:
                  selectedFilter === "buy"
                    ? Colors.green
                    : colors.secondaryText,
                fontWeight: selectedFilter === "buy" ? "700" : "500",
              },
            ]}
          >
            Buys
          </Text>
          <View
            style={[
              styles.filterBadge,
              {
                backgroundColor:
                  selectedFilter === "buy"
                    ? Colors.green
                    : colors.secondaryText,
              },
            ]}
          >
            <Text style={styles.filterBadgeText}>
              {transactions.filter((t) => t.type === "buy").length}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterTab,
            selectedFilter === "sell" && {
              backgroundColor: colors.card,
            },
          ]}
          onPress={() => setSelectedFilter("sell")}
        >
          <Ionicons
            name="arrow-up"
            size={16}
            color={
              selectedFilter === "sell" ? Colors.red : colors.secondaryText
            }
          />
          <Text
            style={[
              styles.filterText,
              {
                color:
                  selectedFilter === "sell" ? Colors.red : colors.secondaryText,
                fontWeight: selectedFilter === "sell" ? "700" : "500",
              },
            ]}
          >
            Sells
          </Text>
          <View
            style={[
              styles.filterBadge,
              {
                backgroundColor:
                  selectedFilter === "sell" ? Colors.red : colors.secondaryText,
              },
            ]}
          >
            <Text style={styles.filterBadgeText}>
              {transactions.filter((t) => t.type === "sell").length}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Transaction List */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredTransactions.length > 0 ? (
          filteredTransactions.map((item, index) => (
            <TransactionCard key={item.id} item={item} index={index} />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <View
              style={[
                styles.emptyIconContainer,
                { backgroundColor: colors.card },
              ]}
            >
              <Ionicons
                name="receipt-outline"
                size={48}
                color={colors.secondaryText}
              />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              No {selectedFilter !== "all" ? selectedFilter : ""} transactions
            </Text>
            <Text style={[styles.emptyText, { color: colors.secondaryText }]}>
              {selectedFilter === "all"
                ? "Your trading activity will appear here"
                : `You haven't made any ${selectedFilter} transactions yet`}
            </Text>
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
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    fontWeight: "500",
  },
  filterContainer: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 20,
    padding: 4,
    borderRadius: 12,
    gap: 4,
  },
  filterTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
    gap: 6,
  },
  filterText: {
    fontSize: 14,
  },
  filterBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: "center",
  },
  filterBadgeText: {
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
    gap: 12,
  },
  transactionCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 16,
    borderRadius: 16,
  },
  transactionLeft: {
    flex: 1,
    flexDirection: "row",
    gap: 12,
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  transactionInfo: {
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  transactionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  transactionType: {
    fontSize: 16,
    fontWeight: "600",
  },
  transactionSymbol: {
    fontSize: 16,
    fontWeight: "700",
  },
  transactionName: {
    fontSize: 13,
  },
  transactionDetails: {
    fontSize: 12,
  },
  transactionRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 4,
  },
  transactionTotal: {
    fontSize: 17,
    fontWeight: "700",
  },
  transactionTime: {
    fontSize: 12,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    textTransform: "capitalize",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    gap: 16,
  },
  emptyIconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    textAlign: "center",
    paddingHorizontal: 32,
    lineHeight: 20,
  },
});
