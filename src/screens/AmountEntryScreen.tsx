import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../navigation/types';
import theme from '../theme/design-system';

type Props = NativeStackScreenProps<RootStackParamList, 'AmountEntry'>;

export default function AmountEntryScreen({ navigation }: Props) {
  const [amount, setAmount] = useState('');

  const handleContinue = () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    navigation.navigate('PaymentMethod', { amount });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />

      {/* Logo and Brand */}
      <View style={styles.logoSection}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <Text style={styles.brandText}>Tap X</Text>
      </View>

      {/* Content */}
      <View style={styles.content}>
        {/* Amount Input */}
        <View style={styles.section}>
          <Text style={styles.label}>Amount</Text>
          <View style={styles.amountContainer}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={theme.colors.opacity.white30}
              autoFocus
            />
          </View>
        </View>

        {/* Continue Button */}
        <TouchableOpacity
          style={[
            styles.continueButton,
            !amount && styles.continueButtonDisabled,
          ]}
          onPress={handleContinue}
          disabled={!amount}
          activeOpacity={0.8}>
          <Text style={styles.continueButtonText}>
            Continue →
          </Text>
        </TouchableOpacity>

        {/* Info */}
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            Enter the payment amount and tap Continue to select your payment method
          </Text>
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
  logoSection: {
    alignItems: 'center',
    paddingTop: theme.spacing['3xl'],
    paddingBottom: theme.spacing.lg,
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: theme.spacing.md,
  },
  brandText: {
    fontSize: theme.typography.fontSize.h3,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  content: {
    flex: 1,
    padding: theme.spacing.xl,
    justifyContent: 'center',
  },
  section: {
    marginBottom: theme.spacing['3xl'],
  },
  label: {
    fontSize: theme.typography.fontSize.bodySmall,
    fontWeight: theme.typography.fontWeight.semibold,
    color: theme.colors.neutrals.smokeGray,
    marginBottom: theme.spacing.md,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.opacity.white5,
    borderRadius: theme.borderRadius.xl,
    borderWidth: 2,
    borderColor: theme.colors.opacity.white10,
    padding: theme.spacing.xl,
  },
  currencySymbol: {
    fontSize: 48,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    marginRight: theme.spacing.base,
  },
  amountInput: {
    flex: 1,
    fontSize: 48,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.white,
    padding: 0,
  },
  continueButton: {
    backgroundColor: theme.colors.neutrals.white,
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.borderRadius.full,
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
    ...theme.shadows.md,
  },
  continueButtonDisabled: {
    backgroundColor: theme.colors.opacity.white10,
    opacity: 0.5,
  },
  continueButtonText: {
    fontSize: theme.typography.fontSize.h4,
    fontWeight: theme.typography.fontWeight.bold,
    color: theme.colors.neutrals.black,
  },
  infoBox: {
    ...theme.components.card.glass,
    padding: theme.spacing.base,
  },
  infoText: {
    fontSize: theme.typography.fontSize.bodySmall,
    color: theme.colors.neutrals.smokeGray,
    textAlign: 'center',
    lineHeight: 20,
  },
});



