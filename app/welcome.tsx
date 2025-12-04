import { Link } from 'expo-router';
import { View, Text, TouchableOpacity, StyleSheet, useColorScheme } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function Welcome() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const colors = {
    background: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F5F5F5',
    text: isDark ? '#FFFFFF' : '#000000',
    textSecondary: isDark ? '#8E8E93' : '#6E6E73',
    green: '#00C805',
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.contentWrapper}>
        <Animated.View entering={FadeInDown.duration(400)} style={styles.authContainer}>
          <View style={[styles.authIconContainer, { backgroundColor: colors.card }]}>
            <Ionicons name='trending-up' size={60} color={colors.green} />
          </View>
          <Text style={[styles.authTitle, { color: colors.text }]}>Welcome to Stock Simulator</Text>
          <Text style={[styles.authSubtitle, { color: colors.textSecondary }]}>
            Practice trading with virtual money. Learn the markets risk-free.
          </Text>

          <View style={styles.authButtons}>
            <Link href='/(auth)/sign-in' asChild>
              <TouchableOpacity
                style={[styles.authButton, styles.authButtonPrimary, { backgroundColor: colors.green }]}
              >
                <Text style={styles.authButtonText}>Sign In</Text>
              </TouchableOpacity>
            </Link>

            <Link href='/(auth)/sign-up' asChild>
              <TouchableOpacity
                style={[
                  styles.authButton,
                  styles.authButtonSecondary,
                  {
                    backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
                    borderColor: colors.green,
                  },
                ]}
              >
                <Text style={[styles.authButtonTextSecondary, { color: colors.green }]}>Create Account</Text>
              </TouchableOpacity>
            </Link>
          </View>

          <View style={styles.authFeatures}>
            <View style={styles.authFeature}>
              <Ionicons name='checkmark-circle' size={20} color={colors.green} />
              <Text style={[styles.authFeatureText, { color: colors.textSecondary }]}>
                $100,000 virtual cash to start
              </Text>
            </View>
            <View style={styles.authFeature}>
              <Ionicons name='checkmark-circle' size={20} color={colors.green} />
              <Text style={[styles.authFeatureText, { color: colors.textSecondary }]}>Real-time market data</Text>
            </View>
            <View style={styles.authFeature}>
              <Ionicons name='checkmark-circle' size={20} color={colors.green} />
              <Text style={[styles.authFeatureText, { color: colors.textSecondary }]}>Track your performance</Text>
            </View>
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  authContainer: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  authIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 32,
  },
  authTitle: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  authSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 48,
  },
  authButtons: {
    width: '100%',
    gap: 16,
    marginBottom: 48,
  },
  authButton: {
    width: '100%',
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authButtonPrimary: {
    shadowColor: '#00C805',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  authButtonSecondary: {
    borderWidth: 2,
  },
  authButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  authButtonTextSecondary: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  authFeatures: {
    gap: 20,
    width: '100%',
  },
  authFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  authFeatureText: {
    fontSize: 15,
    flex: 1,
  },
});
