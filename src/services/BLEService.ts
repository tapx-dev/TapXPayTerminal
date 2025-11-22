import { decode as atob, encode as btoa } from 'base-64';
import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager, Device, State } from 'react-native-ble-plx';
import CONFIG from '../config';

// UUIDs for TapXPay Protocol
// ⚠️ MUST MATCH BLEPeripheralService.ts AND BLEManager.swift!
const TAPXPAY_SERVICE_UUID = '0000181D-0000-1000-8000-00805f9b34fb'; // Standard Weight Scale UUID
const PAYMENT_REQUEST_CHARACTERISTIC_UUID = '00001235-0000-1000-8000-00805f9b34fb';
const PAYMENT_RESPONSE_CHARACTERISTIC_UUID = '00001236-0000-1000-8000-00805f9b34fb';

export interface PaymentRequest {
  amount: string;
  currency: string;
  cryptoType: 'USDC' | 'SOL' | 'ETH';
  merchantAddress: string; // Solana address to receive payment
  usdcMintAddress: string; // USDC token mint address
  network: string; // 'mainnet-beta' or 'devnet'
  merchantId: string;
  timestamp: number;
}

export interface PaymentResponse {
  status: 'pending' | 'completed' | 'failed';
  transactionId?: string;
  transactionSignature?: string; // Solana transaction signature
  error?: string;
}

class BLEService {
  private manager: BleManager;
  private connectedDevice: Device | null = null;
  private onPaymentResponseCallback: ((response: PaymentResponse) => void) | null = null;

  constructor() {
    this.manager = new BleManager();
  }

  /**
   * Request necessary Bluetooth permissions on Android
   */
  async requestPermissions(): Promise<boolean> {
    console.log('\n🔐 REQUESTING BLUETOOTH PERMISSIONS:');
    console.log('  ├─ Platform:', Platform.OS);
    console.log('  └─ Android Version:', Platform.Version);
    
    if (Platform.OS === 'android') {
      try {
        // Android 12+ (API 31+)
        if (Platform.Version >= 31) {
          console.log('  └─ Mode: Android 12+ (API 31+)');
          console.log('     ├─ BLUETOOTH_SCAN');
          console.log('     ├─ BLUETOOTH_CONNECT');
          console.log('     ├─ BLUETOOTH_ADVERTISE');
          console.log('     └─ ACCESS_FINE_LOCATION');
          
          const granted = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ]);

          console.log('\n📋 PERMISSION RESULTS:');
          Object.entries(granted).forEach(([permission, status]) => {
            const emoji = status === PermissionsAndroid.RESULTS.GRANTED ? '✅' : '❌';
            console.log(`  ${emoji} ${permission.split('.').pop()}: ${status}`);
          });

          const allGranted = (
            granted['android.permission.BLUETOOTH_SCAN'] === PermissionsAndroid.RESULTS.GRANTED &&
            granted['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED &&
            granted['android.permission.BLUETOOTH_ADVERTISE'] === PermissionsAndroid.RESULTS.GRANTED &&
            granted['android.permission.ACCESS_FINE_LOCATION'] === PermissionsAndroid.RESULTS.GRANTED
          );

          if (!allGranted) {
            console.warn('⚠️  Not all Bluetooth permissions granted!');
          } else {
            console.log('✅ All permissions granted!');
          }

          return allGranted;
        } 
        // Android 11 and below
        else {
          console.log('  └─ Mode: Android 11 and below (API ≤30)');
          console.log('     ├─ ACCESS_FINE_LOCATION');
          console.log('     └─ ACCESS_COARSE_LOCATION');
          
          const granted = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          ]);

          console.log('\n📋 PERMISSION RESULTS:');
          Object.entries(granted).forEach(([permission, status]) => {
            const emoji = status === PermissionsAndroid.RESULTS.GRANTED ? '✅' : '❌';
            console.log(`  ${emoji} ${permission.split('.').pop()}: ${status}`);
          });

          const allGranted = (
            granted['android.permission.ACCESS_FINE_LOCATION'] === PermissionsAndroid.RESULTS.GRANTED ||
            granted['android.permission.ACCESS_COARSE_LOCATION'] === PermissionsAndroid.RESULTS.GRANTED
          );

          if (!allGranted) {
            console.warn('⚠️  Location permissions not granted!');
          } else {
            console.log('✅ Location permissions granted!');
          }

          return allGranted;
        }
      } catch (error) {
        console.error('❌ Permission request error:', error);
        return false;
      }
    }
    // iOS or other platforms
    console.log('  └─ iOS/Other: No runtime permissions needed');
    return true;
  }

  /**
   * Initialize BLE and check if it's powered on
   */
  async initialize(): Promise<boolean> {
    console.log('\n⚡ INITIALIZING BLE SERVICE:');
    
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      console.error('❌ Bluetooth permissions not granted');
      throw new Error('Bluetooth permissions not granted');
    }

    console.log('\n📡 CHECKING BLUETOOTH STATE:');
    const state = await this.manager.state();
    console.log('  └─ Current State:', state);
    
    if (state !== State.PoweredOn) {
      console.log('⏳ Waiting for Bluetooth to power on...');
      
      // Wait for Bluetooth to be powered on
      return new Promise((resolve) => {
        const subscription = this.manager.onStateChange((newState) => {
          console.log('  └─ State Changed:', newState);
          
          if (newState === State.PoweredOn) {
            console.log('✅ Bluetooth is now powered on!');
            subscription.remove();
            resolve(true);
          }
        }, true);

        // Timeout after 10 seconds
        setTimeout(() => {
          console.warn('⚠️  Bluetooth power on timeout (10s)');
          subscription.remove();
          resolve(false);
        }, 10000);
      });
    }

    console.log('✅ Bluetooth is powered on and ready!');
    return true;
  }

  /**
   * Start scanning for wallet devices
   */
  async startScanning(
    onDeviceFound: (device: Device) => void,
    onError?: (error: Error) => void,
    scanAllDevices: boolean = false
  ): Promise<void> {
    try {
      await this.initialize();

      console.log('═══════════════════════════════════════════════════');
      console.log('🔍 Starting BLE scan for TapXPay wallets...');
      console.log('Service UUID:', TAPXPAY_SERVICE_UUID);
      console.log('Scan Mode:', scanAllDevices ? 'ALL DEVICES' : 'TapXPay Service Only');
      console.log('═══════════════════════════════════════════════════');
      
      // If scanAllDevices is true, scan for all devices. Otherwise, only TapXPay service
      const serviceUUIDs = scanAllDevices ? null : [TAPXPAY_SERVICE_UUID];
      
      this.manager.startDeviceScan(
        serviceUUIDs,
        { allowDuplicates: false },
        (error, device) => {
          if (error) {
            console.error('❌ Scan error:', error);
            onError?.(error);
            return;
          }

          if (device) {
            const isTapXPay = device.serviceUUIDs?.includes(TAPXPAY_SERVICE_UUID);
            const deviceIcon = isTapXPay ? '💰' : '📱';
            
            console.log(`\n${deviceIcon} DEVICE DISCOVERED:`);
            console.log('  ├─ Name:', device.name || 'Unknown');
            console.log('  ├─ ID:', device.id);
            console.log('  ├─ RSSI:', device.rssi, 'dBm');
            console.log('  ├─ Connectable:', device.isConnectable);
            console.log('  ├─ Service UUIDs:', device.serviceUUIDs?.join(', ') || 'None advertised');
            console.log('  ├─ Local Name:', device.localName || 'N/A');
            console.log('  ├─ TxPowerLevel:', device.txPowerLevel || 'N/A');
            console.log('  ├─ MTU:', device.mtu || 'N/A');
            console.log('  └─ TapXPay Device:', isTapXPay ? '✅ YES' : '❌ NO');
            console.log('─'.repeat(50));
            
            onDeviceFound(device);
          }
        }
      );
    } catch (error) {
      console.error('❌ Failed to start scanning:', error);
      onError?.(error as Error);
    }
  }

  /**
   * Stop scanning for devices
   */
  stopScanning(): void {
    this.manager.stopDeviceScan();
    console.log('Stopped BLE scanning');
  }

  /**
   * Connect to a wallet device
   */
  async connectToDevice(device: Device): Promise<boolean> {
    try {
      console.log('\n🔗 CONNECTING TO DEVICE:');
      console.log('  ├─ Name:', device.name || device.id);
      console.log('  ├─ ID:', device.id);
      console.log('  └─ RSSI:', device.rssi, 'dBm');
      
      // Connect to device
      const connectedDevice = await device.connect();
      this.connectedDevice = connectedDevice;
      
      console.log('✅ Connection established!');
      console.log('  └─ Discovering services...');

      // Discover services and characteristics
      await connectedDevice.discoverAllServicesAndCharacteristics();

      console.log('✅ Services discovered!');
      console.log('  └─ Setting up payment monitoring...');
      
      // Monitor payment response characteristic
      this.monitorPaymentResponse();

      console.log('✅ Ready to send payment request!');
      return true;
    } catch (error) {
      console.error('❌ Connection error:', error);
      return false;
    }
  }

  /**
   * Create a payment request with merchant Solana address
   */
  createPaymentRequest(amount: string, currency: string = 'USD'): PaymentRequest {
    return {
      amount,
      currency,
      cryptoType: 'USDC',
      merchantAddress: CONFIG.solana.merchantAddress,
      usdcMintAddress: CONFIG.solana.usdcMintAddress,
      network: CONFIG.solana.network,
      merchantId: 'MERCHANT_' + Date.now(),
      timestamp: Date.now(),
    };
  }

  /**
   * Send payment request to connected wallet device
   */
  async sendPaymentRequest(paymentRequest: PaymentRequest): Promise<boolean> {
    if (!this.connectedDevice) {
      console.error('❌ No device connected');
      return false;
    }

    try {
      // Convert payment request to JSON and then to base64
      const jsonData = JSON.stringify(paymentRequest);
      const base64Data = btoa(jsonData);

      console.log('\n💳 SENDING PAYMENT REQUEST:');
      console.log('  ├─ Amount:', paymentRequest.amount, paymentRequest.currency);
      console.log('  ├─ Crypto Type:', paymentRequest.cryptoType);
      console.log('  ├─ Merchant ID:', paymentRequest.merchantId);
      console.log('  ├─ Timestamp:', new Date(paymentRequest.timestamp).toLocaleString());
      console.log('  ├─ Service UUID:', TAPXPAY_SERVICE_UUID);
      console.log('  ├─ Characteristic UUID:', PAYMENT_REQUEST_CHARACTERISTIC_UUID);
      console.log('  ├─ JSON Size:', jsonData.length, 'bytes');
      console.log('  └─ Base64 Size:', base64Data.length, 'bytes');

      // Write to payment request characteristic
      await this.connectedDevice.writeCharacteristicWithResponseForService(
        TAPXPAY_SERVICE_UUID,
        PAYMENT_REQUEST_CHARACTERISTIC_UUID,
        base64Data
      );

      console.log('✅ Payment request sent successfully!');
      console.log('  └─ Waiting for customer response...');
      return true;
    } catch (err) {
      console.error('❌ Failed to send payment request:', err);
      return false;
    }
  }

  private monitorSubscription: any = null;

  /**
   * Monitor payment response from wallet
   */
  private monitorPaymentResponse(): void {
    if (!this.connectedDevice) return;

    console.log('\n👀 MONITORING PAYMENT RESPONSE:');
    console.log('  ├─ Service UUID:', TAPXPAY_SERVICE_UUID);
    console.log('  └─ Characteristic UUID:', PAYMENT_RESPONSE_CHARACTERISTIC_UUID);

    try {
      this.monitorSubscription = this.connectedDevice.monitorCharacteristicForService(
        TAPXPAY_SERVICE_UUID,
        PAYMENT_RESPONSE_CHARACTERISTIC_UUID,
        (error, characteristic) => {
          if (error) {
            console.error('❌ Monitor error:', error);
            return;
          }

          if (characteristic?.value) {
            try {
              console.log('\n📨 PAYMENT RESPONSE RECEIVED:');
              console.log('  ├─ Raw Value Length:', characteristic.value.length, 'bytes');
              
              // Decode base64 to JSON
              const jsonData = atob(characteristic.value);
              const response: PaymentResponse = JSON.parse(jsonData);
              
              console.log('  ├─ Status:', response.status);
              console.log('  ├─ Transaction ID:', response.transactionId || 'N/A');
              console.log('  ├─ Transaction Signature:', response.transactionSignature || 'N/A');
              console.log('  └─ Error:', response.error || 'None');
              
              if (response.status === 'completed') {
                console.log('✅ PAYMENT SUCCESSFUL! 🎉');
              } else if (response.status === 'failed') {
                console.log('❌ PAYMENT FAILED!');
              }
              
              this.onPaymentResponseCallback?.(response);
            } catch (parseError) {
              console.error('❌ Failed to parse payment response:', parseError);
            }
          }
        }
      );
    } catch (error) {
      console.error('❌ Failed to setup monitoring:', error);
    }
  }

  /**
   * Set callback for payment response
   */
  setPaymentResponseCallback(callback: (response: PaymentResponse) => void): void {
    this.onPaymentResponseCallback = callback;
  }

  /**
   * Disconnect from current device
   */
  async disconnect(): Promise<void> {
    console.log('🔌 Disconnecting from device...');
    
    try {
      // Clean up monitoring subscription first
      if (this.monitorSubscription) {
        console.log('  └─ Removing monitoring subscription...');
        this.monitorSubscription.remove();
        this.monitorSubscription = null;
      }

      // Then disconnect from device
      if (this.connectedDevice) {
        const deviceName = this.connectedDevice.name || this.connectedDevice.id;
        console.log(`  └─ Cancelling connection to ${deviceName}...`);
        
        try {
          await this.connectedDevice.cancelConnection();
          console.log('✅ Disconnected from device');
        } catch (disconnectError) {
          // Device may already be disconnected, which is fine
          console.log('ℹ️ Device already disconnected or error:', disconnectError);
        }
        
        this.connectedDevice = null;
      } else {
        console.log('  └─ No device connected');
      }

      // Clear callback
      this.onPaymentResponseCallback = null;
      
      console.log('✅ Disconnect cleanup complete');
    } catch (error) {
      console.error('❌ Error during disconnect cleanup:', error);
      // Still clear the device reference to prevent further issues
      this.connectedDevice = null;
      this.monitorSubscription = null;
      this.onPaymentResponseCallback = null;
    }
  }

  /**
   * Cleanup resources
   */
  async destroy(): Promise<void> {
    console.log('🧹 Destroying BLE Service...');
    
    try {
      // Stop scanning first
      this.stopScanning();
      
      // Disconnect from device
      await this.disconnect();
      
      // Destroy manager
      this.manager.destroy();
      
      console.log('✅ BLE Service destroyed');
    } catch (error) {
      console.error('❌ Error destroying BLE Service:', error);
    }
  }
}

// Export singleton instance
export default new BLEService();

