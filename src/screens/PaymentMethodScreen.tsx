import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import POSLink from '../modules/POSLink';
import { SolanaTransactionBuilder } from '../services/SolanaTransactionBuilder';
import theme from '../theme/design-system';

type Props = NativeStackScreenProps<RootStackParamList, 'PaymentMethod'>;

export default function PaymentMethodScreen({ route, navigation }: Props) {
  const { amount } = route.params;
  const [processing, setProcessing] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [testingSolana, setTestingSolana] = useState(false);
  const [solanaStatus, setSolanaStatus] = useState<'idle' | 'success' | 'error'>('idle');

  useEffect(() => {
    initializePOSLink();
  }, []);

  const initializePOSLink = async () => {
    try {
      console.log('Initializing POSLink in AIDL mode...');
      const result = await POSLink.init('AIDL', '', '');
      
      if (result.success) {
        setInitialized(true);
        console.log('✅ POSLink initialized:', result);
      }
    } catch (error: any) {
      console.error('Failed to initialize POSLink:', error);
    }
  };

  const handleCardPayment = async () => {
    if (!initialized) {
      Alert.alert(
        'Terminal Not Ready',
        'Payment terminal is not initialized. Please check PAX device connection.',
      );
      return;
    }

    setProcessing(true);

    try {
      const amountCents = parseFloat(amount) * 100;
      const result = await POSLink.chargeContactless(amountCents, 'USD');

      if (result.success) {
        Alert.alert(
          'Payment Successful! 🎉',
          `USD $${amount}\n\nTransaction approved!\nRef: ${result.code || 'N/A'}`,
          [
            { text: 'New Payment', onPress: () => navigation.navigate('AmountEntry') },
            { text: 'Done', style: 'cancel' },
          ]
        );
      } else {
        console.log('Payment failed - Full result:', result);
        
        const errorDetails = [
          `Code: ${result.code || 'N/A'}`,
          `Message: ${result.message || 'Unknown error'}`,
          result.rcCode ? `RC Code: ${result.rcCode}` : null,
          result.rcMessage ? `RC Message: ${result.rcMessage}` : null,
        ].filter(Boolean).join('\n');
        
        Alert.alert(
          'Payment Failed',
          errorDetails,
          [{ text: 'Try Again', style: 'default' }]
        );
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Payment processing failed');
    } finally {
      setProcessing(false);
    }
  };

  const handleCryptoPayment = () => {
    navigation.navigate('Crypto', { amount });
  };

  const testSolanaRPC = async () => {
    setTestingSolana(true);
    setSolanaStatus('idle');
    
    try {
      console.log('🧪 Testing Solana RPC from PaymentMethodScreen...');
      const success = await SolanaTransactionBuilder.testRpcConnection();
      
      if (success) {
        setSolanaStatus('success');
        Alert.alert(
          '✅ Solana RPC Connected',
          'Successfully connected to Solana Devnet!\n\nYou can now accept crypto payments.',
          [{ text: 'OK' }]
        );
      } else {
        setSolanaStatus('error');
        Alert.alert(
          '❌ Connection Failed',
          'Could not connect to Solana RPC. Please check your internet connection and try again.',
          [{ text: 'OK' }]
        );
      }
    } catch (error: any) {
      setSolanaStatus('error');
      Alert.alert(
        '❌ RPC Test Failed',
        error.message || 'An error occurred while testing Solana connection.',
        [{ text: 'OK' }]
      );
    } finally {
      setTestingSolana(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Content */}
      <View style={styles.content}>
        {/* Back Button */}
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>

        {/* Amount Display */}
        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>Payment Amount</Text>
          <View style={styles.amountDisplay}>
            <Text style={styles.displayCurrencySymbol}>$</Text>
            <Text style={styles.displayAmount}>{amount}</Text>
          </View>
        </View>

        {/* Section Title */}
        <Text style={styles.sectionTitle}>Select Payment Method</Text>

        {/* Payment Method Buttons */}
        <View style={styles.methodsContainer}>
          <TouchableOpacity
            style={[
              styles.methodButton, 
              styles.cardButton,
              (processing || !initialized) && styles.methodButtonDisabled
            ]}
            onPress={handleCardPayment}
            disabled={processing || !initialized}
            activeOpacity={0.8}>
            <View style={styles.iconContainer}>
              <Text style={styles.methodIcon}>💳</Text>
            </View>
            <Text style={styles.methodTitle}>Credit/Debit Card</Text>
            <Text style={styles.methodDescription}>
              {processing ? 'Waiting for tap...' : 'Apple Pay, Google Pay, or tap card'}
            </Text>
            {processing && (
              <ActivityIndicator color={theme.colors.semantic.success} size="small" style={styles.loader} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.methodButton, styles.cryptoButton]}
            onPress={handleCryptoPayment}
            disabled={processing}
            activeOpacity={0.8}>
            <View style={styles.iconContainer}>
              <Text style={styles.methodIcon}>◎</Text>
            </View>
            <Text style={styles.methodTitle}>Cryptocurrency</Text>
            <Text style={styles.methodDescription}>
              Pay with USDC, Solana, or Ethereum
            </Text>
          </TouchableOpacity>
        </View>

        {/* Solana RPC Test Button */}
        <View style={styles.testSection}>
          <TouchableOpacity
            style={[
              styles.testButton,
              testingSolana && styles.testButtonDisabled,
              solanaStatus === 'success' && styles.testButtonSuccess,
              solanaStatus === 'error' && styles.testButtonError,
            ]}
            onPress={testSolanaRPC}
            disabled={testingSolana}
            activeOpacity={0.7}>
            {testingSolana ? (
              <ActivityIndicator color={theme.colors.neutrals.white} size="small" />
            ) : (
              <>
                <Text style={styles.testButtonIcon}>
                  {solanaStatus === 'success' ? '✅' : solanaStatus === 'error' ? '❌' : '🔍'}
                </Text>
                <Text style={styles.testButtonText}>
                  {solanaStatus === 'success' ? 'Solana RPC Connected' : 
                   solanaStatus === 'error' ? 'Connection Failed - Retry' : 
                   'Test Solana Connection'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.neutrals.black,
  },
  content: {
    flex: 1,
    padding: theme.spacing.xl,
  },
  backButton: {
    marginBottom: theme.spacing.xl,
  },
  backText: {
    fontSize: theme.typography.fontSize.body,
    color: theme.colors.neutrals.white,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  amountSection: {
    marginBottom: theme.spacing['2xl'],
  },
  amountLabel: {
    fontSize: theme.typography.fontSize.bodySmall,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.neutrals.smokeGray,
    marginBottom: theme.spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.opacity.white5,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.opacity.white10,
    padding: theme.spacing.lg,
    justifyContent: 'center',
  },
  displayCurrencySymbol: {
    fontSize: 32,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    marginRight: theme.spacing.sm,
  },
  displayAmount: {
    fontSize: 32,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
  },
  sectionTitle: {
    fontSize: theme.typography.fontSize.h4,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    marginBottom: theme.spacing.lg,
    textAlign: 'center',
  },
  methodsContainer: {
    gap: theme.spacing.base,
  },
  methodButton: {
    ...theme.components.card.glass,
    padding: theme.spacing.xl,
    alignItems: 'center',
    borderWidth: 2,
  },
  methodButtonDisabled: {
    opacity: 0.6,
  },
  cardButton: {
    borderColor: theme.colors.semantic.success,
  },
  cryptoButton: {
    borderColor: theme.colors.semantic.warning,
  },
  iconContainer: {
    width: 80,
    height: 80,
    backgroundColor: theme.colors.opacity.white10,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.base,
    borderWidth: 1,
    borderColor: theme.colors.opacity.white20,
  },
  methodIcon: {
    fontSize: 40,
  },
  methodTitle: {
    fontSize: theme.typography.fontSize.h4,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    marginBottom: theme.spacing.sm,
  },
  methodDescription: {
    fontSize: theme.typography.fontSize.bodySmall,
    color: theme.colors.neutrals.smokeGray,
    textAlign: 'center',
  },
  loader: {
    marginTop: theme.spacing.md,
  },
  testSection: {
    marginTop: theme.spacing['2xl'],
    paddingTop: theme.spacing.xl,
    borderTopWidth: 1,
    borderTopColor: theme.colors.opacity.white10,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.opacity.white5,
    borderRadius: theme.borderRadius.md,
    borderWidth: 1,
    borderColor: theme.colors.opacity.white20,
    padding: theme.spacing.base,
    gap: theme.spacing.sm,
  },
  testButtonDisabled: {
    opacity: 0.6,
  },
  testButtonSuccess: {
    backgroundColor: theme.colors.opacity.success10,
    borderColor: theme.colors.semantic.success,
  },
  testButtonError: {
    backgroundColor: theme.colors.opacity.error10,
    borderColor: theme.colors.semantic.error,
  },
  testButtonIcon: {
    fontSize: 20,
  },
  testButtonText: {
    fontSize: theme.typography.fontSize.bodySmall,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.neutrals.white,
  },
});

