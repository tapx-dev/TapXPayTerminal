# TapXPay Terminal - Bluetooth Low Energy Integration

## Overview

The Terminal app now supports Bluetooth Low Energy (BLE) connectivity for crypto payments. When a merchant selects cryptocurrency as a payment method, the terminal automatically:

1. Starts scanning for nearby TapXPay wallet devices
2. Displays available wallets for connection
3. Connects to the selected wallet device
4. Sends payment requirements (amount, crypto type, merchant ID)
5. Waits for payment confirmation from the wallet
6. Displays transaction result

## Architecture

### BLE Service (`src/services/BLEService.ts`)

A singleton service that manages all BLE operations:

- **Device Discovery**: Scans for devices advertising the TapXPay service UUID
- **Connection Management**: Handles device connections and disconnections
- **Data Transfer**: Sends payment requests and receives payment responses
- **Permission Handling**: Manages Bluetooth permissions for Android 12+

### Protocol Details

#### Service UUID
- `00001234-0000-1000-8000-00805f9b34fb` - TapXPay Service

#### Characteristics
- `00001235-0000-1000-8000-00805f9b34fb` - Payment Request (Write)
- `00001236-0000-1000-8000-00805f9b34fb` - Payment Response (Notify)

#### Payment Request Format
```typescript
{
  amount: string;          // Payment amount in USD
  currency: string;        // "USD"
  cryptoType: 'USDC' | 'SOL' | 'ETH';
  merchantId: string;      // Unique merchant identifier
  timestamp: number;       // Unix timestamp
}
```

#### Payment Response Format
```typescript
{
  status: 'pending' | 'completed' | 'failed';
  transactionId?: string;  // Blockchain transaction ID
  error?: string;          // Error message if failed
}
```

### CryptoScreen Integration

The `CryptoScreen` component now includes:

1. **Automatic Scanning**: Starts BLE scanning on mount
2. **Device List**: Displays discovered wallet devices
3. **Connection Status**: Shows real-time connection status
4. **Payment Flow**: Automatically sends payment request when connected
5. **Result Handling**: Displays success/failure messages

## Permissions

### Android

The following permissions are required and added to `AndroidManifest.xml`:

```xml
<!-- Basic Bluetooth -->
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />

<!-- Android 12+ -->
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />

<uses-feature android:name="android.hardware.bluetooth_le" android:required="true" />
```

### iOS

Add to `Info.plist`:

```xml
<key>NSBluetoothAlwaysUsageDescription</key>
<string>TapXPay needs Bluetooth to connect with customer wallets for crypto payments</string>
<key>NSBluetoothPeripheralUsageDescription</key>
<string>TapXPay needs Bluetooth to connect with customer wallets for crypto payments</string>
```

## Usage Flow

### For Merchants

1. Open Terminal app
2. Enter payment amount
3. Select "Cryptocurrency" payment method
4. Select crypto type (USDC, SOL, or ETH)
5. Terminal automatically starts scanning for wallets
6. When customer's wallet appears, tap to connect
7. Payment request is sent automatically
8. Wait for customer to confirm on their device
9. Transaction result displayed

### For Developers

```typescript
import BLEService from '../services/BLEService';

// Start scanning
await BLEService.startScanning(
  (device) => console.log('Found:', device),
  (error) => console.error('Error:', error)
);

// Connect to device
const success = await BLEService.connectToDevice(device);

// Send payment request
const paymentRequest = {
  amount: '10.00',
  currency: 'USD',
  cryptoType: 'USDC',
  merchantId: 'MERCHANT_123',
  timestamp: Date.now(),
};
await BLEService.sendPaymentRequest(paymentRequest);

// Listen for response
BLEService.setPaymentResponseCallback((response) => {
  console.log('Payment status:', response.status);
});

// Cleanup
BLEService.disconnect();
```

## Testing

### Prerequisites

1. Two devices with Bluetooth LE support
2. TapXPay Terminal app on merchant device
3. TapXPay Wallet app on customer device (with BLE peripheral mode)

### Test Scenarios

1. **Device Discovery**
   - Open Crypto screen
   - Verify scanning starts automatically
   - Verify devices appear in list

2. **Connection**
   - Tap on discovered wallet
   - Verify connection status changes
   - Verify "Connected" state shows

3. **Payment Request**
   - Verify payment request sends automatically
   - Check wallet device receives request
   - Verify correct amount and crypto type

4. **Payment Response**
   - Complete payment on wallet device
   - Verify terminal receives confirmation
   - Verify success alert displays

5. **Error Handling**
   - Test connection failure
   - Test payment declined
   - Test timeout scenarios

## Troubleshooting

### "Bluetooth permissions not granted"
- Check app permissions in device settings
- Grant Location permission (required for BLE scanning)
- Grant Bluetooth permissions

### "No devices found"
- Verify Bluetooth is enabled
- Ensure wallet app is running and advertising
- Check that both apps use same service UUID
- Try moving devices closer together

### "Connection failed"
- Ensure wallet app is in foreground
- Check Bluetooth signal strength
- Try restarting Bluetooth on both devices
- Verify wallet app implements BLE peripheral correctly

### "Payment request not received"
- Check characteristic UUIDs match
- Verify MTU size supports payload
- Check encryption/encoding (base64)
- Enable BLE logging for debugging

## Security Considerations

1. **Data Encryption**: Payment data is currently base64 encoded. Consider adding encryption for production.
2. **Device Verification**: Implement device authentication to prevent MITM attacks.
3. **Timeout Handling**: Payment requests should timeout after reasonable period.
4. **Connection Security**: Consider implementing BLE pairing for sensitive transactions.

## Future Enhancements

1. **QR Code Fallback**: If BLE fails, show QR code as backup
2. **Multiple Connections**: Support multiple wallets simultaneously
3. **Device Pairing**: Remember previously connected devices
4. **Signal Strength**: Show RSSI indicator for device proximity
5. **Background Processing**: Handle payments while app is backgrounded

## Dependencies

- `react-native-ble-plx`: ^3.2.1 - BLE communication library

## Related Files

- `src/services/BLEService.ts` - Core BLE functionality
- `src/screens/CryptoScreen.tsx` - UI integration
- `android/app/src/main/AndroidManifest.xml` - Android permissions
- `ios/TapXPayTerminal/Info.plist` - iOS permissions (to be added)

