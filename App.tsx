/**
 * TapXPay Terminal
 * Main App with Navigation
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AmountEntryScreen from './src/screens/AmountEntryScreen';
import PaymentMethodScreen from './src/screens/PaymentMethodScreen';
import CryptoScreen from './src/screens/CryptoScreen';
import theme from './src/theme/design-system';

export type RootStackParamList = {
  AmountEntry: undefined;
  PaymentMethod: { amount: string };
  Crypto: { amount: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function App(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="AmountEntry"
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: theme.colors.neutrals.black },
          }}
        >
          <Stack.Screen 
            name="AmountEntry" 
            component={AmountEntryScreen}
            options={{ title: 'Enter Amount' }}
          />
          <Stack.Screen 
            name="PaymentMethod" 
            component={PaymentMethodScreen}
            options={{ title: 'Payment Method' }}
          />
          <Stack.Screen 
            name="Crypto" 
            component={CryptoScreen}
            options={{ title: 'Crypto Payment' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
