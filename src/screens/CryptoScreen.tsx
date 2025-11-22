import React, { useState, useEffect } from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import BLEPeripheralService, {
  TransactionDetails,
  PaymentConfirmation,
} from '../services/BLEPeripheralService';
import { SolanaTransactionBuilder } from '../services/SolanaTransactionBuilder';
import CONFIG from '../config';
import theme from '../theme/design-system';

// Test customer wallet (for testing - replace with actual customer wallet)
const TEST_CUSTOMER_WALLET = 'HXtBm8XZbxaTt41uqaKhwUAa6Z1aPyvJdsZVENiWsetg';

type Props = NativeStackScreenProps<RootStackParamList, 'Crypto'>;

type PaymentStatus = 
  | 'preparing' 
  | 'advertising' 
  | 'waiting_for_wallet' 
  | 'wallet_connected'
  | 'processing' 
  | 'success' 
  | 'failed';

export default function CryptoScreen({ route, navigation }: Props) {
  const { amount } = route.params;
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('preparing');
  const [transactionDetails, setTransactionDetails] = useState<TransactionDetails | null>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [transactionSignature, setTransactionSignature] = useState<string>('');

  useEffect(() => {
    startBLEAdvertising();

    // Setup callbacks
    BLEPeripheralService.onClientConnected(() => {
      console.log('📱 Wallet connected!');
      setPaymentStatus('wallet_connected');
      BLEPeripheralService.sendTransactionDetailsToWallet();
    });

    BLEPeripheralService.onPaymentConfirmed(handlePaymentConfirmation);

    // Cleanup on unmount
    return () => {
      BLEPeripheralService.stopAdvertising();
    };
  }, []);

  const startBLEAdvertising = async () => {
    setPaymentStatus('preparing');

    try {
      console.log('📡 Preparing payment request...');
      console.log(`   Amount: $${amount}`);

      // Test RPC connection first
      console.log('🧪 Testing Solana RPC connection...');
      const rpcOk = await SolanaTransactionBuilder.testRpcConnection();
      
      if (!rpcOk) {
        throw new Error('Cannot connect to Solana RPC. Please check your internet connection.');
      }

      console.log('✅ RPC connection successful, building transaction...');

      // Build the serialized transaction on the Terminal
      const invoice = `INV-${Date.now()}`;
      const serializedTransaction = await SolanaTransactionBuilder.buildUSDCTransferTransaction({
        amount: amount,
        customerWallet: TEST_CUSTOMER_WALLET,
        invoice: invoice,
      });

      console.log('✅ Transaction built successfully on Terminal!');
      console.log(`   Transaction size: ${serializedTransaction.length} chars`);

      // Create transaction details with the serialized transaction
      const txDetails = BLEPeripheralService.createTransactionDetails(
        amount,
        'USDC Payment via TapXPay',
        invoice,
        serializedTransaction // Include the pre-built transaction
      );

      setTransactionDetails(txDetails);

      // Start advertising
      const success = await BLEPeripheralService.startAdvertising(txDetails);

      if (success) {
        setPaymentStatus('advertising');
        console.log('✅ Ready for wallet connection');
        console.log('   Transaction ready for signature');
      } else {
        setPaymentStatus('failed');
        setErrorMessage('Failed to start BLE advertising');
      }
    } catch (error: any) {
      console.error('❌ Failed to create transaction:', error);
      setPaymentStatus('failed');
      setErrorMessage(error.message || 'Failed to initialize payment');
      Alert.alert(
        'Transaction Error',
        'Failed to create transaction. Please try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const handlePaymentConfirmation = async (confirmation: PaymentConfirmation) => {
    console.log('Payment confirmation received:', confirmation);

    switch (confirmation.status) {
      case 'confirmed':
        setPaymentStatus('processing');
        
        // Verify the transaction signature on-chain if provided
        if (confirmation.transactionSignature) {
          console.log('✅ Transaction signature received!');
          console.log(`   Signature: ${confirmation.transactionSignature}`);
          console.log(`   View on explorer: https://explorer.solana.com/tx/${confirmation.transactionSignature}?cluster=devnet`);
          
          setPaymentStatus('success');
          setTransactionSignature(confirmation.transactionSignature);
          
          // Show success alert
          setTimeout(() => {
            Alert.alert(
              'Payment Successful! 🎉',
              `Transaction completed on Solana!\n\nSignature: ${confirmation.transactionSignature?.substring(0, 20)}...`,
              [
                { 
                  text: 'Done', 
                  onPress: () => navigation.navigate('AmountEntry') 
                }
              ]
            );
          }, 500);
        } else {
          setPaymentStatus('failed');
          setErrorMessage('No transaction signature received');
        }
        break;

      case 'completed':
        setPaymentStatus('success');
        if (confirmation.transactionSignature) {
          setTransactionSignature(confirmation.transactionSignature);
        }
        setTimeout(() => {
          Alert.alert(
            'Payment Successful! 🎉',
            `Transaction: ${confirmation.transactionSignature?.substring(0, 20)}...`,
            [{ text: 'Done', onPress: () => navigation.navigate('AmountEntry') }]
          );
        }, 500);
        break;

      case 'rejected':
        setPaymentStatus('failed');
        setErrorMessage('Payment rejected by user');
        break;

      default:
        if (confirmation.error) {
          setPaymentStatus('failed');
          setErrorMessage(confirmation.error);
        }
    }
  };

  const handleCancel = () => {
    BLEPeripheralService.stopAdvertising();
    navigation.goBack();
  };

  const getStatusMessage = (): string => {
    switch (paymentStatus) {
      case 'preparing':
        return 'Preparing payment terminal...';
      case 'advertising':
        return 'Waiting for wallet to connect...';
      case 'waiting_for_wallet':
        return 'Tap your phone to the terminal';
      case 'wallet_connected':
        return 'Wallet connected! Sending details...';
      case 'processing':
        return 'Processing payment...';
      case 'success':
        return 'Payment completed successfully!';
      case 'failed':
        return 'Payment failed';
      default:
        return 'Initializing...';
    }
  };

  const getStatusEmoji = (): string => {
    switch (paymentStatus) {
      case 'preparing':
        return '⚙️';
      case 'advertising':
      case 'waiting_for_wallet':
        return '📡';
      case 'wallet_connected':
        return '✅';
      case 'processing':
        return '⏳';
      case 'success':
        return '🎉';
      case 'failed':
        return '❌';
      default:
        return '📱';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel} style={styles.backButton}>
          <Text style={styles.backText}>← Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>USDC Payment</Text>
        <Text style={styles.headerSubtitle}>Solana Blockchain</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Amount Display */}
        <View style={styles.amountSection}>
          <Text style={styles.amountLabel}>Amount to Charge</Text>
          <View style={styles.amountDisplay}>
            <Text style={styles.currencySymbol}>$</Text>
            <Text style={styles.amountText}>{amount}</Text>
            <Text style={styles.usdcText}>USDC</Text>
          </View>
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <Text style={styles.statusEmoji}>{getStatusEmoji()}</Text>
          <Text style={styles.statusTitle}>{getStatusMessage()}</Text>
          
          {(paymentStatus === 'preparing' || 
            paymentStatus === 'advertising' || 
            paymentStatus === 'processing') && (
            <ActivityIndicator color={theme.colors.semantic.warning} size="large" style={styles.spinner} />
          )}

          {paymentStatus === 'advertising' && (
            <Text style={styles.statusHint}>
              Customer should tap their phone with TapXPay wallet to this terminal
            </Text>
          )}

          {paymentStatus === 'wallet_connected' && (
            <Text style={styles.statusHint}>
              Sending transaction details to wallet...
            </Text>
          )}

          {paymentStatus === 'failed' && errorMessage && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          {paymentStatus === 'success' && transactionSignature && (
            <View style={styles.successBox}>
              <Text style={styles.successLabel}>Transaction ID:</Text>
              <Text style={styles.transactionId}>
                {transactionSignature.substring(0, 40)}...
              </Text>
            </View>
          )}
        </View>

        {/* Transaction Details */}
        {transactionDetails && (
          <View style={styles.detailsCard}>
            <Text style={styles.detailsTitle}>Payment Details</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Network:</Text>
              <Text style={styles.detailValue}>{transactionDetails.network}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Token:</Text>
              <Text style={styles.detailValue}>USDC</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Merchant:</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {transactionDetails.merchantAddress.substring(0, 20)}...
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Invoice:</Text>
              <Text style={styles.detailValue}>{transactionDetails.invoice}</Text>
            </View>
          </View>
        )}

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Text style={styles.infoIcon}>💡</Text>
          <Text style={styles.infoText}>
            This payment uses BLE (Bluetooth Low Energy) to securely communicate with the customer's wallet. 
            The transaction is processed on the Solana blockchain.
          </Text>
        </View>

        {/* Actions */}
        {(paymentStatus === 'failed' || paymentStatus === 'success') && (
          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => navigation.navigate('AmountEntry')}
            activeOpacity={0.8}>
            <Text style={styles.doneButtonText}>
              {paymentStatus === 'success' ? 'New Payment' : 'Try Again'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.neutrals.black,
  },
  header: {
    backgroundColor: theme.colors.neutrals.black,
    padding: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.opacity.white5,
  },
  backButton: {
    marginBottom: theme.spacing.md,
  },
  backText: {
    fontSize: theme.typography.fontSize.body,
    color: theme.colors.neutrals.white,
    fontWeight: theme.typography.fontWeight.semibold,
  },
  headerTitle: {
    fontSize: theme.typography.fontSize.h3,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    marginBottom: theme.spacing.xs,
  },
  headerSubtitle: {
    fontSize: theme.typography.fontSize.bodySmall,
    color: theme.colors.neutrals.smokeGray,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: theme.spacing.lg,
  },
  amountSection: {
    marginBottom: theme.spacing.xl,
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
    borderWidth: 2,
    borderColor: theme.colors.semantic.warning,
    padding: theme.spacing.xl,
    justifyContent: 'center',
  },
  currencySymbol: {
    fontSize: 32,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.semantic.warning,
    marginRight: theme.spacing.sm,
  },
  amountText: {
    fontSize: 48,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
  },
  usdcText: {
    fontSize: theme.typography.fontSize.h4,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.semantic.warning,
    marginLeft: theme.spacing.md,
  },
  statusCard: {
    ...theme.components.card.glass,
    padding: theme.spacing['2xl'],
    marginBottom: theme.spacing.xl,
    alignItems: 'center',
  },
  statusEmoji: {
    fontSize: 64,
    marginBottom: theme.spacing.base,
  },
  statusTitle: {
    fontSize: theme.typography.fontSize.h4,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    textAlign: 'center',
    marginBottom: theme.spacing.base,
  },
  statusHint: {
    fontSize: theme.typography.fontSize.bodySmall,
    color: theme.colors.neutrals.smokeGray,
    textAlign: 'center',
    lineHeight: 20,
  },
  spinner: {
    marginTop: theme.spacing.base,
  },
  errorBox: {
    backgroundColor: `${theme.colors.semantic.error}1A`,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.base,
    marginTop: theme.spacing.base,
    borderWidth: 1,
    borderColor: `${theme.colors.semantic.error}4D`,
  },
  errorText: {
    color: theme.colors.semantic.errorLight,
    fontSize: theme.typography.fontSize.bodySmall,
    textAlign: 'center',
  },
  successBox: {
    backgroundColor: `${theme.colors.semantic.success}1A`,
    borderRadius: theme.borderRadius.md,
    padding: theme.spacing.base,
    marginTop: theme.spacing.base,
    borderWidth: 1,
    borderColor: `${theme.colors.semantic.success}4D`,
  },
  successLabel: {
    color: theme.colors.semantic.success,
    fontSize: theme.typography.fontSize.caption,
    fontWeight: theme.typography.fontWeight.semibold,
    marginBottom: theme.spacing.sm,
  },
  transactionId: {
    color: theme.colors.semantic.success,
    fontSize: theme.typography.fontSize.caption,
    fontFamily: 'monospace',
  },
  detailsCard: {
    ...theme.components.card.glass,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
  },
  detailsTitle: {
    fontSize: theme.typography.fontSize.body,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    marginBottom: theme.spacing.base,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.md,
  },
  detailLabel: {
    fontSize: theme.typography.fontSize.bodySmall,
    color: theme.colors.neutrals.smokeGray,
  },
  detailValue: {
    fontSize: theme.typography.fontSize.bodySmall,
    color: theme.colors.neutrals.white,
    fontWeight: theme.typography.fontWeight.semibold,
    flex: 1,
    textAlign: 'right',
    marginLeft: theme.spacing.md,
  },
  infoBox: {
    ...theme.components.card.glass,
    padding: theme.spacing.base,
    marginBottom: theme.spacing.xl,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoIcon: {
    fontSize: 24,
    marginRight: theme.spacing.md,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: theme.colors.neutrals.smokeGray,
    lineHeight: 18,
  },
  doneButton: {
    backgroundColor: theme.colors.neutrals.white,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  doneButtonText: {
    fontSize: theme.typography.fontSize.bodyLarge,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.black,
  },
});
