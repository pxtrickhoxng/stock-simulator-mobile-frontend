import React from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  useColorScheme,
  Dimensions,
  Platform,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useUser, useClerk } from '@clerk/clerk-expo';
import { getStatus } from '@/api/stockApi';
import { usePortfolio } from '@/app/context/PortfolioContext';
const { width } = Dimensions.get('window');

// Mock data
const MOCK_PORTFOLIO = {
  totalValue: 48234.56,
  todayChange: 1234.78,
  todayChangePercent: 2.63,
  buyingPower: 12456.32,
};

// Mock data for watchlist (holdings come from portfolio context)
const MOCK_WATCHLIST = [
  {
    symbol: 'TSLA',
    name: 'Tesla, Inc.',
    price: 242.84,
    change: -5.32,
    changePercent: -2.14,
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc.',
    price: 141.8,
    change: -0.92,
    changePercent: -0.64,
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc.',
    price: 175.43,
    change: 4.15,
    changePercent: 2.42,
  },
  {
    symbol: 'META',
    name: 'Meta Platforms',
    price: 478.32,
    change: 6.54,
    changePercent: 1.39,
  },
];

// Generate chart data for different time periods
const generateChartData = (period: string) => {
  const dataPoints: { [key: string]: number } = {
    '1D': 50,
    '1W': 35,
    '1M': 30,
    '3M': 40,
    '1Y': 52,
    ALL: 60,
  };

  const points = dataPoints[period] || 50;

  return Array.from({ length: points }, (_, i) => {
    const baseValue = 46000;
    const variance = period === '1D' ? 500 : period === '1W' ? 1000 : 2000;
    const trend = period === 'ALL' ? i * 30 : period === '1Y' ? i * 20 : 0;
    return baseValue + trend + Math.sin(i / 5) * variance + (Math.random() - 0.5) * 300;
  });
};

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [selectedPeriod, setSelectedPeriod] = React.useState('1D');
  const [chartData, setChartData] = React.useState(generateChartData('1D'));
  const [marketOpen, setMarketOpen] = React.useState(false);
  const [profileModalVisible, setProfileModalVisible] = React.useState(false);

  // Clerk hooks
  const { user } = useUser();
  const { signOut } = useClerk();

  // Get portfolio data from context
  const { portfolio, loading: portfolioLoading, refreshPortfolio } = usePortfolio();
  // Fetch market status on mount
  React.useEffect(() => {
    const fetchMarketStatus = async () => {
      try {
        const status = await getStatus('US'); // US market status
        setMarketOpen(status.isOpen);
      } catch (error) {
        console.error('Failed to fetch market status:', error);
        // Fallback to false if API fails
        setMarketOpen(false);
      }
    };

    fetchMarketStatus();
    // Optionally refresh every minute
    const interval = setInterval(fetchMarketStatus, 60000);
    return () => clearInterval(interval);
  }, []);

  const colors = {
    background: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F5F5F5',
    text: isDark ? '#FFFFFF' : '#000000',
    textSecondary: isDark ? '#8E8E93' : '#6E6E73',
    green: '#00C805',
    red: '#FF3B30',
    border: isDark ? '#2C2C2E' : '#E5E5EA',
    searchBg: isDark ? '#1C1C1E' : '#F0F0F0',
  };

  // Use real portfolio data or fallback to mock
  const portfolioData = portfolio || MOCK_PORTFOLIO;
  const holdings = portfolio?.positions || [];
  const isPositive = portfolioData.todayChange >= 0;

  const handlePeriodChange = (period: string) => {
    setSelectedPeriod(period);
    setChartData(generateChartData(period));
  };

  // Filter watchlist - currently showing all since search is removed
  const filteredWatchlist = MOCK_WATCHLIST;

  const handleSignOut = async () => {
    try {
      setProfileModalVisible(false);
      await signOut();
      router.replace('/welcome');
    } catch (err) {
      console.error('Sign out error:', JSON.stringify(err, null, 2));
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Profile Modal */}
      <Modal
        animationType='slide'
        transparent={true}
        visible={profileModalVisible}
        onRequestClose={() => setProfileModalVisible(false)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setProfileModalVisible(false)}>
          <TouchableOpacity activeOpacity={1} onPress={e => e.stopPropagation()}>
            <View style={[styles.modalContent, { backgroundColor: colors.background }]}>
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Profile</Text>
                <TouchableOpacity onPress={() => setProfileModalVisible(false)} style={styles.closeButton}>
                  <Ionicons name='close-circle' size={32} color={colors.textSecondary} />
                </TouchableOpacity>
              </View>
              {/* Profile Icon */}
              <View style={styles.profileIconContainer}>
                <View style={[styles.profileIconCircle, { backgroundColor: colors.card }]}>
                  <Ionicons name='person' size={60} color={colors.textSecondary} />
                </View>
              </View>
              {/* User Info */}
              <View style={styles.userInfoContainer}>
                <Text style={[styles.userName, { color: colors.text }]}>
                  {user?.firstName && user?.lastName
                    ? `${user.firstName} ${user.lastName}`
                    : user?.firstName || user?.lastName || 'User'}
                </Text>
                <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
                  {user?.primaryEmailAddress?.emailAddress || 'No email'}
                </Text>
              </View>

              {/* Account Details */}
              <View style={styles.detailsContainer}>
                <View style={[styles.detailRow, { backgroundColor: colors.card }]}>
                  <View style={styles.detailLeft}>
                    <Ionicons name='calendar-outline' size={20} color={colors.textSecondary} />
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Member Since</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>

                <View style={[styles.detailRow, { backgroundColor: colors.card }]}>
                  <View style={styles.detailLeft}>
                    <Ionicons name='time-outline' size={20} color={colors.textSecondary} />
                    <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>Last Sign In</Text>
                  </View>
                  <Text style={[styles.detailValue, { color: colors.text }]}>
                    {user?.lastSignInAt ? new Date(user.lastSignInAt).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
              </View>
              {/* Sign Out Button */}
              <TouchableOpacity
                style={[styles.signOutButton, { backgroundColor: colors.red }]}
                onPress={handleSignOut}
                activeOpacity={0.8}
              >
                <Ionicons name='log-out-outline' size={20} color='#FFFFFF' />
                <Text style={styles.signOutText}>Sign Out</Text>
              </TouchableOpacity>
              {/* Version Info */}
              <Text style={[styles.versionText, { color: colors.textSecondary }]}>Stock Simulator v1.0.0</Text>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {portfolioLoading ? (
        <View style={[styles.container, styles.centered]}>
          <ActivityIndicator size='large' color={colors.green} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading portfolio...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          onScroll={() => refreshPortfolio()}
          scrollEventThrottle={400}
        >
          {/* Header */}
          <Animated.View entering={FadeInDown.duration(400).delay(0)} style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>Portfolio</Text>
              <View
                style={[
                  styles.marketBadge,
                  {
                    backgroundColor: marketOpen ? colors.green : colors.textSecondary,
                  },
                ]}
              >
                <View style={[styles.marketDot, { backgroundColor: '#FFFFFF' }]} />
                <Text style={styles.marketText}>{marketOpen ? 'Market Open' : 'Market Closed'}</Text>
              </View>
            </View>
            <TouchableOpacity onPress={() => setProfileModalVisible(true)}>
              <Ionicons name='person-circle-outline' size={32} color={colors.textSecondary} />
            </TouchableOpacity>
          </Animated.View>

          {/* Portfolio Value */}
          <Animated.View entering={FadeInDown.duration(400).delay(100)} style={styles.portfolioValue}>
            <Text style={[styles.portfolioAmount, { color: colors.text }]}>
              $
              {portfolioData.totalValue.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <View style={styles.changeContainer}>
              <Ionicons
                name={isPositive ? 'trending-up' : 'trending-down'}
                size={16}
                color={isPositive ? colors.green : colors.red}
              />
              <Text style={[styles.changeText, { color: isPositive ? colors.green : colors.red }]}>
                $
                {Math.abs(portfolioData.todayChange).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                ({isPositive ? '+' : ''}
                {portfolioData.todayChangePercent.toFixed(2)}%)
              </Text>
            </View>
            <Text style={[styles.todayLabel, { color: colors.textSecondary }]}>Today</Text>
          </Animated.View>

          {/* Time Period Selector */}
          <Animated.View entering={FadeInDown.duration(400).delay(200)} style={styles.periodContainer}>
            {['1D', '1W', '1M', '3M', '1Y', 'ALL'].map(period => (
              <TouchableOpacity
                key={period}
                onPress={() => handlePeriodChange(period)}
                style={[
                  styles.periodButton,
                  selectedPeriod === period && styles.periodButtonActive,
                  selectedPeriod === period && { backgroundColor: colors.card },
                ]}
              >
                <Text
                  style={[
                    styles.periodText,
                    { color: colors.textSecondary },
                    selectedPeriod === period && {
                      color: colors.text,
                      fontWeight: '700',
                    },
                  ]}
                >
                  {period}
                </Text>
              </TouchableOpacity>
            ))}
          </Animated.View>

          {/* Mini Chart */}
          <Animated.View entering={FadeInDown.duration(400).delay(250)} style={styles.chartContainer}>
            <MiniChart data={chartData} color={isPositive ? colors.green : colors.red} />
          </Animated.View>

          {/* Buying Power */}
          <Animated.View
            entering={FadeInDown.duration(400).delay(300)}
            style={[styles.buyingPowerCard, { backgroundColor: colors.card }]}
          >
            <View style={styles.buyingPowerLeft}>
              <Text style={[styles.buyingPowerLabel, { color: colors.textSecondary }]}>Buying Power</Text>
              <Text style={[styles.buyingPowerAmount, { color: colors.text }]}>
                $
                {(portfolio?.cash || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
            <Ionicons name='wallet-outline' size={24} color={colors.textSecondary} />
          </Animated.View>

          {/* Quick Actions */}
          <Animated.View entering={FadeInDown.duration(400).delay(350)} style={styles.actionsContainer}>
            <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.card }]}>
              <View style={[styles.actionIconContainer, { backgroundColor: colors.green }]}>
                <Ionicons name='add' size={24} color='#FFFFFF' />
              </View>
              <Text style={[styles.actionText, { color: colors.text }]}>Deposit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.card }]}
              onPress={() => router.push('/markets?focusSearch=true')}
            >
              <View style={[styles.actionIconContainer, { backgroundColor: isDark ? '#0A84FF' : '#007AFF' }]}>
                <Ionicons name='search' size={24} color='#FFFFFF' />
              </View>
              <Text style={[styles.actionText, { color: colors.text }]}>Search</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.actionButton, { backgroundColor: colors.card }]}>
              <View style={[styles.actionIconContainer, { backgroundColor: isDark ? '#FF9F0A' : '#FF9500' }]}>
                <Ionicons name='list' size={24} color='#FFFFFF' />
              </View>
              <Text style={[styles.actionText, { color: colors.text }]}>Lists</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Holdings Section */}
          <Animated.View entering={FadeInDown.duration(400).delay(400)} style={styles.holdingsContainer}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Holdings</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.textSecondary }]}>
                {holdings.length} {holdings.length === 1 ? 'position' : 'positions'}
              </Text>
            </View>

            {holdings.length === 0 ? (
              <EmptyState
                icon='briefcase-outline'
                title='No holdings yet'
                subtitle='Start investing to see your portfolio here'
                colors={colors}
              />
            ) : (
              holdings.map((holding, index) => (
                <HoldingCard
                  key={holding.symbol}
                  holding={holding}
                  colors={colors}
                  isDark={isDark}
                  delay={450 + index * 50}
                />
              ))
            )}
          </Animated.View>

          {/* Watchlist */}
          <Animated.View entering={FadeInDown.duration(400).delay(600)} style={styles.watchlistContainer}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Watchlist</Text>
              <TouchableOpacity activeOpacity={0.6}>
                <Ionicons name='add-circle-outline' size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {filteredWatchlist.length === 0 ? (
              <EmptyState
                icon='star-outline'
                title='No stocks in watchlist'
                subtitle='Add stocks to track them here'
                colors={colors}
              />
            ) : (
              filteredWatchlist.map((stock, index) => (
                <StockCard key={stock.symbol} stock={stock} colors={colors} isDark={isDark} delay={650 + index * 50} />
              ))
            )}
          </Animated.View>
        </ScrollView>
      )}
    </View>
  );
}

// Mini Chart Component (using native components only)
function MiniChart({ data, color }: { data: number[]; color: string }) {
  const chartWidth = width - 48;
  const chartHeight = 120;
  const maxValue = Math.max(...data);
  const minValue = Math.min(...data);
  const range = maxValue - minValue;

  return (
    <View
      style={{
        width: chartWidth,
        height: chartHeight,
        marginTop: 16,
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 2,
      }}
    >
      {data.map((value, index) => {
        const barHeight = ((value - minValue) / range) * chartHeight;
        const opacity = 0.3 + (index / data.length) * 0.7; // Gradient effect

        return (
          <View
            key={index}
            style={{
              flex: 1,
              height: barHeight,
              backgroundColor: color,
              opacity: opacity,
              borderRadius: 1,
            }}
          />
        );
      })}
    </View>
  );
}

// Empty State Component
function EmptyState({
  icon,
  title,
  subtitle,
  colors,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  colors: any;
}) {
  return (
    <View style={styles.emptyState}>
      <View style={[styles.emptyIconContainer, { backgroundColor: colors.card }]}>
        <Ionicons name={icon} size={40} color={colors.textSecondary} />
      </View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
    </View>
  );
}

// Animated Pressable Card Wrapper
function AnimatedPressable({
  children,
  onPress,
  style,
  delay,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
  delay: number;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  return (
    <Animated.View entering={FadeInDown.duration(400).delay(delay)}>
      <Animated.View style={animatedStyle}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          activeOpacity={1}
          style={style}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

// Holding Card Component
function HoldingCard({
  holding,
  colors,
  isDark,
  delay,
}: {
  holding: {
    symbol: string;
    name: string;
    shares: number;
    avgCost: number;
    currentPrice: number;
    totalValue: number;
    totalGain: number;
    totalGainPercent: number;
  };
  colors: any;
  isDark: boolean;
  delay: number;
}) {
  const isPositive = holding.totalGain >= 0;

  return (
    <AnimatedPressable
      delay={delay}
      onPress={() => router.push(`/stock/${holding.symbol}`)}
      style={[
        styles.holdingCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          ...Platform.select({
            ios: {
              shadowColor: isDark ? '#FFFFFF' : '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.15 : 0.08,
              shadowRadius: 4,
            },
            android: {
              elevation: 2,
            },
          }),
        },
      ]}
    >
      <View style={styles.holdingLeft}>
        <Text style={[styles.holdingSymbol, { color: colors.text }]}>{holding.symbol}</Text>
        <Text style={[styles.holdingShares, { color: colors.textSecondary }]}>
          {holding.shares} {holding.shares === 1 ? 'share' : 'shares'}
        </Text>
      </View>

      <View style={styles.holdingRight}>
        <Text style={[styles.holdingValue, { color: colors.text }]}>
          $
          {holding.totalValue.toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </Text>
        <View style={styles.holdingGainContainer}>
          <View
            style={[
              styles.percentageBadge,
              {
                backgroundColor: isPositive ? `${colors.green}15` : `${colors.red}15`,
              },
            ]}
          >
            <Ionicons
              name={isPositive ? 'trending-up' : 'trending-down'}
              size={12}
              color={isPositive ? colors.green : colors.red}
            />
            <Text style={[styles.holdingGainPercent, { color: isPositive ? colors.green : colors.red }]}>
              {isPositive ? '+' : ''}
              {holding.totalGainPercent.toFixed(2)}%
            </Text>
          </View>
        </View>
      </View>
    </AnimatedPressable>
  );
}

// Stock Card Component
function StockCard({
  stock,
  colors,
  isDark,
  delay,
}: {
  stock: (typeof MOCK_WATCHLIST)[0];
  colors: any;
  isDark: boolean;
  delay: number;
}) {
  const isPositive = stock.change >= 0;

  return (
    <AnimatedPressable
      delay={delay}
      onPress={() => router.push(`/stock/${stock.symbol}`)}
      style={[
        styles.stockCard,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          ...Platform.select({
            ios: {
              shadowColor: isDark ? '#FFFFFF' : '#000000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: isDark ? 0.15 : 0.08,
              shadowRadius: 4,
            },
            android: {
              elevation: 2,
            },
          }),
        },
      ]}
    >
      <View style={styles.stockInfo}>
        <Text style={[styles.stockSymbol, { color: colors.text }]}>{stock.symbol}</Text>
        <Text style={[styles.stockName, { color: colors.textSecondary }]} numberOfLines={1}>
          {stock.name}
        </Text>
      </View>

      <View style={styles.stockPriceContainer}>
        <Text style={[styles.stockPrice, { color: colors.text }]}>${stock.price.toFixed(2)}</Text>
        <View
          style={[
            styles.percentageBadge,
            {
              backgroundColor: isPositive ? `${colors.green}15` : `${colors.red}15`,
            },
          ]}
        >
          <Ionicons
            name={isPositive ? 'caret-up' : 'caret-down'}
            size={12}
            color={isPositive ? colors.green : colors.red}
          />
          <Text style={[styles.stockChange, { color: isPositive ? colors.green : colors.red }]}>
            {isPositive ? '+' : ''}
            {stock.changePercent.toFixed(2)}%
          </Text>
        </View>
      </View>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerLeft: {
    gap: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  marketBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  marketDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  marketText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  searchContainer: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
  },
  portfolioValue: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  portfolioAmount: {
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -1,
  },
  changeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  changeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  todayLabel: {
    fontSize: 14,
    marginTop: 4,
  },
  periodContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginTop: 24,
    gap: 8,
  },
  periodButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  periodButtonActive: {
    // backgroundColor set dynamically
  },
  periodText: {
    fontSize: 13,
    fontWeight: '600',
  },
  chartContainer: {
    paddingHorizontal: 24,
    marginTop: 8,
  },
  buyingPowerCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 24,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
  },
  buyingPowerLeft: {
    gap: 4,
  },
  buyingPowerLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  buyingPowerAmount: {
    fontSize: 20,
    fontWeight: '700',
  },
  actionsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginTop: 24,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  actionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  holdingsContainer: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
  },
  sectionSubtitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  holdingCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  holdingLeft: {
    gap: 4,
  },
  holdingSymbol: {
    fontSize: 17,
    fontWeight: '700',
  },
  holdingShares: {
    fontSize: 13,
  },
  holdingRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  holdingValue: {
    fontSize: 17,
    fontWeight: '600',
  },
  holdingGainContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  holdingGain: {
    fontSize: 13,
    fontWeight: '600',
  },
  holdingGainPercent: {
    fontSize: 13,
    fontWeight: '600',
  },
  percentageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 3,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 32,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  watchlistContainer: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  stockCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  stockInfo: {
    flex: 1,
  },
  stockSymbol: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 2,
  },
  stockName: {
    fontSize: 13,
  },
  stockPriceContainer: {
    alignItems: 'flex-end',
  },
  stockPrice: {
    fontSize: 17,
    fontWeight: '600',
    marginBottom: 2,
  },
  stockChangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  stockChange: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Profile Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 8,
    paddingHorizontal: 24,
    paddingBottom: 40,
    minHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  modalTitle: {
    fontSize: 28,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  profileIconContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  profileIconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfoContainer: {
    alignItems: 'center',
    paddingBottom: 32,
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 6,
  },
  userEmail: {
    fontSize: 15,
  },
  detailsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    marginTop: 8,
  },
});
