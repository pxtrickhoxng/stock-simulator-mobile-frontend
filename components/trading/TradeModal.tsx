import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  useColorScheme,
  Alert,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { usePortfolio } from '@/app/context/PortfolioContext';

interface TradeModalProps {
  visible: boolean;
  onClose: () => void;
  symbol: string;
  companyName: string;
  currentPrice: number;
}

type TradeType = 'buy' | 'sell';

export default function TradeModal({ visible, onClose, symbol, companyName, currentPrice }: TradeModalProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? Colors.dark : Colors.light;

  const { portfolio, buyStock, sellStock, getPosition } = usePortfolio();
  const position = getPosition(symbol);

  const [tradeType, setTradeType] = useState<TradeType>('buy');
  const [shares, setShares] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const sharesNum = parseInt(shares) || 0;
  const totalCost = sharesNum * currentPrice;
  const availableCash = portfolio?.cash || 0;
  const availableShares = position?.shares || 0;

  const canBuy = sharesNum > 0 && totalCost <= availableCash;
  const canSell = sharesNum > 0 && sharesNum <= availableShares;
  const canTrade = tradeType === 'buy' ? canBuy : canSell;

  const handleTrade = async () => {
    if (!canTrade) return;

    Keyboard.dismiss();
    setIsProcessing(true);

    try {
      if (tradeType === 'buy') {
        await buyStock(symbol, sharesNum, currentPrice);
        Alert.alert(
          'Success',
          `Successfully bought ${sharesNum} ${sharesNum === 1 ? 'share' : 'shares'} of ${symbol}`,
          [{ text: 'OK', onPress: onClose }]
        );
      } else {
        await sellStock(symbol, sharesNum, currentPrice);
        Alert.alert('Success', `Successfully sold ${sharesNum} ${sharesNum === 1 ? 'share' : 'shares'} of ${symbol}`, [
          { text: 'OK', onPress: onClose },
        ]);
      }
      setShares('');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Transaction failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    setShares('');
    setTradeType('buy');
    onClose();
  };

  const incrementShares = (amount: number) => {
    const newValue = Math.max(0, sharesNum + amount);
    setShares(newValue.toString());
  };

  return (
    <Modal visible={visible} animationType='slide' transparent onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={handleClose} />

        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          {/* Handle Bar */}
          <View style={styles.handleBar}>
            <View style={[styles.handle, { backgroundColor: colors.secondaryText }]} />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={[styles.symbol, { color: colors.text }]}>{symbol}</Text>
              <Text style={[styles.companyName, { color: colors.secondaryText }]}>{companyName}</Text>
            </View>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <Ionicons name='close' size={24} color={colors.text} />
            </TouchableOpacity>
          </View>

          {/* Trade Type Tabs */}
          <View style={[styles.tabContainer, { backgroundColor: colors.card }]}>
            <TouchableOpacity
              style={[styles.tab, tradeType === 'buy' && [styles.tabActive, { backgroundColor: Colors.green }]]}
              onPress={() => setTradeType('buy')}
            >
              <Text style={[styles.tabText, { color: tradeType === 'buy' ? '#FFFFFF' : colors.text }]}>Buy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, tradeType === 'sell' && [styles.tabActive, { backgroundColor: Colors.red }]]}
              onPress={() => setTradeType('sell')}
            >
              <Text style={[styles.tabText, { color: tradeType === 'sell' ? '#FFFFFF' : colors.text }]}>Sell</Text>
            </TouchableOpacity>
          </View>

          {/* Current Price */}
          <View style={[styles.priceCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.priceLabel, { color: colors.secondaryText }]}>Current Price</Text>
            <Text style={[styles.priceValue, { color: colors.text }]}>${currentPrice.toFixed(2)}</Text>
          </View>

          {/* Shares Input */}
          <View style={styles.sharesSection}>
            <Text style={[styles.inputLabel, { color: colors.text }]}>Shares</Text>

            <View style={styles.sharesInputContainer}>
              <TouchableOpacity
                style={[styles.adjustButton, { backgroundColor: colors.card }]}
                onPress={() => incrementShares(-1)}
              >
                <Ionicons name='remove' size={20} color={colors.text} />
              </TouchableOpacity>

              <TextInput
                style={[styles.sharesInput, { backgroundColor: colors.card, color: colors.text }]}
                value={shares}
                onChangeText={setShares}
                keyboardType='number-pad'
                placeholder='0'
                placeholderTextColor={colors.secondaryText}
                maxLength={6}
              />

              <TouchableOpacity
                style={[styles.adjustButton, { backgroundColor: colors.card }]}
                onPress={() => incrementShares(1)}
              >
                <Ionicons name='add' size={20} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Quick Amount Buttons */}
            <View style={styles.quickAmounts}>
              {[1, 5, 10, 25].map(amount => (
                <TouchableOpacity
                  key={amount}
                  style={[styles.quickButton, { backgroundColor: colors.card }]}
                  onPress={() => setShares(amount.toString())}
                >
                  <Text style={[styles.quickButtonText, { color: colors.text }]}>{amount}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Summary */}
          <View style={[styles.summaryCard, { backgroundColor: colors.card }]}>
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>
                {tradeType === 'buy' ? 'Total Cost' : 'Total Proceeds'}
              </Text>
              <Text style={[styles.summaryValue, { color: colors.text }]}>
                ${totalCost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            </View>

            {tradeType === 'buy' && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>Buying Power</Text>
                <Text style={[styles.summaryValue, { color: canBuy ? colors.text : Colors.red }]}>
                  ${availableCash.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </Text>
              </View>
            )}

            {tradeType === 'sell' && position && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.secondaryText }]}>Shares Owned</Text>
                <Text style={[styles.summaryValue, { color: canSell ? colors.text : Colors.red }]}>
                  {availableShares} {availableShares === 1 ? 'share' : 'shares'}
                </Text>
              </View>
            )}
          </View>

          {/* Error Messages */}
          {sharesNum > 0 && !canTrade && (
            <View style={[styles.errorCard, { backgroundColor: `${Colors.red}15` }]}>
              <Ionicons name='warning' size={16} color={Colors.red} />
              <Text style={[styles.errorText, { color: Colors.red }]}>
                {tradeType === 'buy'
                  ? 'Insufficient buying power'
                  : `You only own ${availableShares} ${availableShares === 1 ? 'share' : 'shares'}`}
              </Text>
            </View>
          )}

          {/* Action Button */}
          <TouchableOpacity
            style={[
              styles.actionButton,
              {
                backgroundColor: !canTrade ? colors.card : tradeType === 'buy' ? Colors.green : Colors.red,
              },
            ]}
            onPress={handleTrade}
            disabled={!canTrade || isProcessing}
          >
            {isProcessing ? (
              <ActivityIndicator color='#FFFFFF' />
            ) : (
              <Text style={styles.actionButtonText}>
                {tradeType === 'buy' ? 'Buy' : 'Sell'}{' '}
                {sharesNum > 0 ? `${sharesNum} ${sharesNum === 1 ? 'Share' : 'Shares'}` : 'Stock'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  handleBar: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  headerLeft: {
    flex: 1,
  },
  symbol: {
    fontSize: 24,
    fontWeight: '700',
  },
  companyName: {
    fontSize: 14,
    marginTop: 2,
  },
  closeButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 24,
    marginBottom: 20,
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabActive: {
    // backgroundColor set dynamically
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
  },
  priceCard: {
    marginHorizontal: 24,
    marginBottom: 20,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: 14,
  },
  priceValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  sharesSection: {
    marginHorizontal: 24,
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  sharesInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  adjustButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sharesInput: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  quickButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  quickButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  errorCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionButton: {
    marginHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '700',
  },
});
