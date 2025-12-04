import * as React from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
  StyleSheet,
  useColorScheme,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useSignUp } from '@clerk/clerk-expo';
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';

export default function SignUpScreen() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const router = useRouter();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [emailAddress, setEmailAddress] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [pendingVerification, setPendingVerification] = React.useState(false);
  const [code, setCode] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const colors = {
    background: isDark ? '#000000' : '#FFFFFF',
    card: isDark ? '#1C1C1E' : '#F5F5F5',
    text: isDark ? '#FFFFFF' : '#000000',
    textSecondary: isDark ? '#8E8E93' : '#6E6E73',
    border: isDark ? '#2C2C2E' : '#E5E5EA',
    green: '#00C805',
    red: '#FF3B30',
  };

  // Handle submission of sign-up form
  const onSignUpPress = async () => {
    if (!isLoaded || loading) return;

    if (!emailAddress || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      console.log('📝 Creating sign-up with email:', emailAddress);

      const result = await signUp.create({
        emailAddress,
        password,
      });

      console.log('✅ Sign-up created:', result);
      console.log('Sign-up status:', signUp.status);
      console.log('Sign-up ID:', signUp.id);

      console.log('📧 Preparing email verification...');
      const verificationResult = await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      console.log('✅ Verification email sent:', verificationResult);

      setPendingVerification(true);
      setLoading(false);
    } catch (err: any) {
      console.error('❌ Sign-up error:', JSON.stringify(err, null, 2));
      Alert.alert('Error', err.errors?.[0]?.message || 'Failed to create account');
      setLoading(false);
    }
  };

  // Handle submission of verification form
  const onVerifyPress = async () => {
    if (!isLoaded || loading) return;

    if (!code) {
      Alert.alert('Error', 'Please enter the verification code');
      return;
    }

    setLoading(true);

    try {
      console.log('🔐 Attempting email verification with code:', code);
      console.log('Current signUp status before verification:', signUp.status);
      console.log('SignUp object:', JSON.stringify(signUp, null, 2));

      const signUpAttempt = await signUp.attemptEmailAddressVerification({
        code,
      });

      console.log('✅ Verification attempt completed');
      console.log('Status:', signUpAttempt.status);
      console.log('Created Session ID:', signUpAttempt.createdSessionId);
      console.log('Full attempt object:', JSON.stringify(signUpAttempt, null, 2));

      // Check if sign-up is complete
      if (signUpAttempt.status === 'complete') {
        console.log('✅ Sign-up complete, setting active session...');

        if (!signUpAttempt.createdSessionId) {
          console.error('❌ No session ID created!');
          Alert.alert('Error', 'Account created but no session. Please try signing in.');
          setLoading(false);
          return;
        }

        await setActive({ session: signUpAttempt.createdSessionId });
        console.log('✅ Session activated successfully');
        router.replace('/(tabs)/home');
      } else {
        console.warn('⚠️ Sign-up not complete, status:', signUpAttempt.status);
        console.warn('Full status object:', JSON.stringify(signUpAttempt, null, 2));
        setLoading(false);
        Alert.alert('Error', `Verification incomplete. Status: ${signUpAttempt.status}`);
      }
    } catch (err: any) {
      console.error('❌ Verification error:', JSON.stringify(err, null, 2));

      // Special handling for "already verified" error
      const errorMessage = err.errors?.[0]?.message || '';
      const errorCode = err.errors?.[0]?.code || '';

      if (errorMessage.toLowerCase().includes('already') || errorCode === 'verification_already_verified') {
        console.log('ℹ️ Email already verified, attempting to activate session...');

        // Email is already verified, try to complete the sign-up
        try {
          // Attempt to complete the sign-up
          if (signUp.status === 'complete' && signUp.createdSessionId) {
            await setActive({ session: signUp.createdSessionId });
            console.log('✅ Session activated after already-verified error');
            router.replace('/(tabs)/home');
            return;
          } else {
            // Try to get the session another way
            console.log('Attempting to reload sign-up state...');
            await signUp.reload();
            if (signUp.status === 'complete' && signUp.createdSessionId) {
              await setActive({ session: signUp.createdSessionId });
              console.log('✅ Session activated after reload');
              router.replace('/(tabs)/home');
              return;
            }
          }
        } catch (sessionErr: any) {
          console.error('❌ Failed to activate session after already-verified:', sessionErr);
        }

        Alert.alert('Already Verified', 'Your email is already verified. Please sign in instead.', [
          {
            text: 'Go to Sign In',
            onPress: () => router.replace('/(auth)/sign-in'),
          },
        ]);
      } else {
        Alert.alert('Error', errorMessage || 'Invalid verification code');
      }

      setLoading(false);
    }
  };

  if (pendingVerification) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps='handled'
          showsVerticalScrollIndicator={false}
        >
          <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: colors.card }]}>
              <Ionicons name='mail-outline' size={40} color={colors.green} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>Verify Your Email</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              We sent a verification code to{'\n'}
              <Text style={{ fontWeight: '600' }}>{emailAddress}</Text>
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(400).delay(100)} style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: colors.text }]}>Verification Code</Text>
              <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Ionicons name='key-outline' size={20} color={colors.textSecondary} />
                <TextInput
                  value={code}
                  placeholder='Enter 6-digit code'
                  placeholderTextColor={colors.textSecondary}
                  keyboardType='number-pad'
                  maxLength={6}
                  onChangeText={setCode}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>

            <TouchableOpacity
              onPress={onVerifyPress}
              disabled={loading}
              style={[styles.signUpButton, { backgroundColor: colors.green }, loading && { opacity: 0.6 }]}
            >
              <Text style={styles.signUpButtonText}>{loading ? 'Verifying...' : 'Verify Email'}</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setPendingVerification(false)} style={styles.backLink}>
              <Text style={[styles.backLinkText, { color: colors.textSecondary }]}>Back to sign up</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps='handled'
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <TouchableOpacity onPress={() => router.push('/welcome')} style={styles.backButton}>
            <Ionicons name='arrow-back' size={24} color={colors.text} />
          </TouchableOpacity>
          <View style={[styles.iconContainer, { backgroundColor: colors.card }]}>
            <Ionicons name='trending-up' size={40} color={colors.green} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Create Account</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Start your trading journey today</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.duration(400).delay(100)} style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Email</Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name='mail-outline' size={20} color={colors.textSecondary} />
              <TextInput
                autoCapitalize='none'
                autoComplete='email'
                keyboardType='email-address'
                value={emailAddress}
                placeholder='your@email.com'
                placeholderTextColor={colors.textSecondary}
                onChangeText={setEmailAddress}
                style={[styles.input, { color: colors.text }]}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={[styles.label, { color: colors.text }]}>Password</Text>
            <View style={[styles.inputContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Ionicons name='lock-closed-outline' size={20} color={colors.textSecondary} />
              <TextInput
                value={password}
                placeholder='At least 8 characters'
                placeholderTextColor={colors.textSecondary}
                secureTextEntry={!showPassword}
                onChangeText={setPassword}
                style={[styles.input, { color: colors.text }]}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity
            onPress={onSignUpPress}
            disabled={loading}
            style={[styles.signUpButton, { backgroundColor: colors.green }, loading && { opacity: 0.6 }]}
          >
            <Text style={styles.signUpButtonText}>{loading ? 'Creating Account...' : 'Create Account'}</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>Already have an account? </Text>
            <Link href='/(auth)/sign-in' asChild>
              <TouchableOpacity>
                <Text style={[styles.footerLink, { color: colors.green }]}>Sign In</Text>
              </TouchableOpacity>
            </Link>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: 20,
    padding: 8,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  form: {
    gap: 24,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
  },
  signUpButton: {
    paddingVertical: 18,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#00C805',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  signUpButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  footerText: {
    fontSize: 15,
  },
  footerLink: {
    fontSize: 15,
    fontWeight: '600',
  },
  backLink: {
    alignSelf: 'center',
    marginTop: 8,
  },
  backLinkText: {
    fontSize: 15,
  },
});
