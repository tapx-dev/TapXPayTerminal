/**
 * BLE Peripheral Service for Terminal
 * Terminal acts as BLE server, advertising payment service
 * Wallet/App Clip acts as BLE client, connecting and receiving transaction details
 */

import { Buffer } from 'buffer';
import { PermissionsAndroid, Platform } from 'react-native';
import BleAdvertiser from 'react-native-ble-advertiser';
import { BleManager, State } from 'react-native-ble-plx';
import CONFIG from '../config';

// TapXPay BLE Protocol UUIDs
// Using 16-bit UUID format for better iOS compatibility
// 0x181D is a standard "Weight Scale" service - we'll repurpose it
const TAPXPAY_SERVICE_UUID = '0000181D-0000-1000-8000-00805f9b34fb'; // Standard format, better iOS discovery
const TX_DETAILS_CHARACTERISTIC_UUID = '00001235-0000-1000-8000-00805f9b34fb'; // Terminal → Wallet
const PAYMENT_RESPONSE_CHARACTERISTIC_UUID = '00001236-0000-1000-8000-00805f9b34fb'; // Wallet → Terminal

// Transaction Details sent from Terminal to Wallet
export interface TransactionDetails {
  amount: string;
  invoice: string;
  description: string;
  currency: string;
  merchantName: string;
  merchantAddress: string; // Solana address
  usdcMintAddress: string; // USDC token mint
  network: string; // 'mainnet-beta' or 'devnet'
  timestamp: number;
  serializedTransaction?: string; // Base58-encoded serialized transaction (built on Terminal)
}

// Payment Confirmation sent from Wallet to Terminal
export interface PaymentConfirmation {
  status: 'confirmed' | 'rejected' | 'processing' | 'completed';
  customerAddress?: string; // Wallet's Solana address
  transactionSignature?: string; // Solana transaction signature
  timestamp: number;
  error?: string;
}

class BLEPeripheralService {
  private manager: BleManager;
  private isAdvertising: boolean = false;
  private isScanning: boolean = false;
  private isConnecting: boolean = false; // Guard to prevent multiple simultaneous connections
  private currentTransaction: TransactionDetails | null = null;
  private onPaymentConfirmedCallback: ((confirmation: PaymentConfirmation) => void) | null = null;
  private onClientConnectedCallback: (() => void) | null = null;
  private connectedWalletDevice: any = null;
  private paymentMonitorSubscription: any = null; // Track monitoring subscription

  constructor() {
    this.manager = new BleManager();
  }

  /**
   * Request Bluetooth permissions
   */
  async requestPermissions(): Promise<boolean> {
    if (Platform.OS === 'android') {
      try {
        if (Platform.Version >= 31) {
          const granted = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
            PermissionsAndroid.PERMISSIONS.BLUETOOTH_ADVERTISE,
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          ]);

          return Object.values(granted).every(
            result => result === PermissionsAndroid.RESULTS.GRANTED
          );
        } else {
          const granted = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          ]);

          return Object.values(granted).some(
            result => result === PermissionsAndroid.RESULTS.GRANTED
          );
        }
      } catch (error) {
        console.error('Permission request error:', error);
        return false;
      }
    }
    return true;
  }

  /**
   * Initialize BLE
   */
  async initialize(): Promise<boolean> {
    const hasPermissions = await this.requestPermissions();
    if (!hasPermissions) {
      throw new Error('Bluetooth permissions not granted');
    }

    const state = await this.manager.state();
    if (state !== State.PoweredOn) {
      return new Promise((resolve) => {
        const subscription = this.manager.onStateChange((newState) => {
          if (newState === State.PoweredOn) {
            subscription.remove();
            resolve(true);
          }
        }, true);

        setTimeout(() => {
          subscription.remove();
          resolve(false);
        }, 10000);
      });
    }

    return true;
  }

  /**
   * Create transaction details for payment
   */
  createTransactionDetails(
    amount: string,
    description: string,
    invoice?: string,
    serializedTransaction?: string
  ): TransactionDetails {
    return {
      amount,
      invoice: invoice || `INV-${Date.now()}`,
      description,
      currency: 'USD',
      merchantName: CONFIG.app.name,
      merchantAddress: CONFIG.solana.merchantAddress,
      usdcMintAddress: CONFIG.solana.usdcMintAddress,
      network: CONFIG.solana.network,
      timestamp: Date.now(),
      serializedTransaction, // Include the pre-built transaction if provided
    };
  }

  /**
   * Start advertising as BLE peripheral
   * Terminal advertises the TapXPay service so wallets can find it
   * ALSO starts scanning for wallet devices (Central-Central mode)
   */
  async startAdvertising(transactionDetails: TransactionDetails): Promise<boolean> {
    try {
      await this.initialize();

      this.currentTransaction = transactionDetails;
      console.log('📡 Starting BLE advertising with transaction:', transactionDetails);

      // Encode ONLY the essential data in manufacturer data
      // Format: amount|merchantPrefix (e.g., "4|6Ugs7aww" = 12 bytes)
      const amount = transactionDetails.amount;
      const merchantPrefix = transactionDetails.merchantAddress.substring(0, 8);
      const txData = `${amount}|${merchantPrefix}`;
      
      console.log('📦 Transaction data:', txData, 'Size:', txData.length, 'bytes');
      
      // Convert string to byte array
      const manufacturerData: number[] = [];
      for (let i = 0; i < txData.length; i++) {
        manufacturerData.push(txData.charCodeAt(i));
      }

      // Set company ID
      BleAdvertiser.setCompanyId(0x004C); // Apple company ID
      
      console.log('📱 Starting BLE broadcast...');
      console.log('   Service UUID:', TAPXPAY_SERVICE_UUID);
      console.log('   Manufacturer data bytes:', manufacturerData.length);
      
      try {
        const result = await BleAdvertiser.broadcast(
          TAPXPAY_SERVICE_UUID,
          manufacturerData,
          {
            advertiseMode: 2, // ADVERTISE_MODE_LOW_LATENCY
            txPowerLevel: 3, // ADVERTISE_TX_POWER_HIGH
            connectable: true, // Changed to true - iOS needs connectable advertisements
            includeDeviceName: false, // DISABLE device name to save space!
            includeTxPowerLevel: false,
          }
        );

        this.isAdvertising = true;
        
        console.log('✅ BLE advertising started:', result);
        console.log('📱 Service UUID:', TAPXPAY_SERVICE_UUID);
        console.log('💰 Amount: $' + amount);
        console.log('🏪 Merchant:', transactionDetails.merchantAddress);
        console.log('📦 Data:', txData);

        // Start scanning for wallet App Clip (Central-Central mode)
        this.startScanningForWallet();

        return true;
      } catch (broadcastError: any) {
        console.error('❌ Broadcast failed:', broadcastError.message);
        
        // If still too large, try without manufacturer data
        console.log('📱 Retrying without manufacturer data...');
        
        const result = await BleAdvertiser.broadcast(
          TAPXPAY_SERVICE_UUID,
          [], // No manufacturer data
          {
            advertiseMode: 2, // ADVERTISE_MODE_LOW_LATENCY
            txPowerLevel: 3, // ADVERTISE_TX_POWER_HIGH
            connectable: true, // Changed to true - iOS needs connectable advertisements
            includeDeviceName: false,
            includeTxPowerLevel: false,
          }
        );
        
        this.isAdvertising = true;
        console.log('✅ BLE advertising started (without data):', result);
        console.log('⚠️ Transaction details NOT in advertisement - App Clip will use defaults');
        
        // Start scanning for wallet App Clip (Central-Central mode)
        this.startScanningForWallet();
        
        return true;
      }
    } catch (error: any) {
      console.error('❌ Failed to start advertising:', error.message || error);
      console.error('   Error details:', JSON.stringify(error));
      return false;
    }
  }

  /**
   * Start scanning for Wallet App Clip (Central-Central mode)
   * Terminal also acts as central to discover nearby wallets
   */
  private startScanningForWallet(): void {
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('🔍 Terminal: Starting scan for Wallet App Clip...');
    console.log('   Looking for service UUID:', TAPXPAY_SERVICE_UUID);
    console.log('   Scan Mode: ALL DEVICES (to see everything nearby)');
    console.log('═══════════════════════════════════════════════════════\n');
    
    this.isScanning = true;

    // Scan for ALL devices (null = all, not filtered by service UUID)
    this.manager.startDeviceScan(
      null, // null = scan for ALL devices
      {
        allowDuplicates: false, // Don't show duplicates
      },
      (error, device) => {
        if (error) {
          console.error('❌ Scan error:', error.message);
          return;
        }

        if (device) {
          // Check if it's a TapXPay device by:
          // 1. Service UUID (if iOS includes it - rare for 128-bit UUIDs)
          // 2. Device name matching "TapXPay Wallet" (iOS always includes this)
          const hasServiceUUID = device.serviceUUIDs?.includes(TAPXPAY_SERVICE_UUID);
          const hasMatchingName = device.name === 'TapXPay Wallet' || device.localName === 'TapXPay Wallet';
          const isTapXPay = hasServiceUUID || hasMatchingName;
          
          const deviceIcon = isTapXPay ? '💰' : '📱';
          
          console.log(`${deviceIcon} DEVICE DISCOVERED:`);
          console.log('  ├─ Name:', device.name || 'Unknown');
          console.log('  ├─ ID:', device.id);
          console.log('  ├─ RSSI:', device.rssi, 'dBm');
          console.log('  ├─ Connectable:', device.isConnectable);
          console.log('  ├─ Service UUIDs:', device.serviceUUIDs?.join(', ') || 'None advertised');
          console.log('  ├─ Local Name:', device.localName || 'N/A');
          console.log('  ├─ Manufacturer Data:', device.manufacturerData ? `${device.manufacturerData.length} bytes` : 'None');
          console.log('  ├─ Has Service UUID:', hasServiceUUID ? '✅ YES' : '❌ NO');
          console.log('  ├─ Has Matching Name:', hasMatchingName ? '✅ YES' : '❌ NO');
          console.log('  └─ TapXPay Wallet:', isTapXPay ? '✅ YES' : '❌ NO');
          console.log('─'.repeat(50));

          // If we found a TapXPay wallet, connect to it
          if (isTapXPay) {
            // Guard: Prevent multiple simultaneous connection attempts
            if (this.isConnecting || this.connectedWalletDevice) {
              console.log('⚠️ Already connecting or connected to wallet, ignoring duplicate discovery');
              return;
            }
            
            console.log('\n🎯 FOUND TAPXPAY WALLET! Connecting...\n');
            console.log('   Match criteria:');
            console.log('   ├─ Service UUID:', hasServiceUUID ? '✅' : '❌');
            console.log('   └─ Device Name:', hasMatchingName ? '✅' : '❌');
            
            // Stop scanning once wallet is found
            this.stopScanningForWallet();

            // Connect to wallet and send transaction details
            this.connectToWallet(device);
          }
        }
      }
    );

    // Timeout after 30 seconds
    setTimeout(() => {
      if (this.isScanning) {
        console.log('\n⏰ Terminal: Scan timeout (30s) - no TapXPay wallet found');
        console.log('   Devices were discovered, but none advertising TapXPay service\n');
        this.stopScanningForWallet();
      }
    }, 30000);
  }

  /**
   * Stop scanning for wallet
   */
  private stopScanningForWallet(): void {
    if (this.isScanning) {
      this.manager.stopDeviceScan();
      this.isScanning = false;
      console.log('\n🛑 Terminal: Stopped scanning for wallet\n');
    }
  }

  /**
   * Connect to wallet device and send transaction details
   */
  private async connectToWallet(device: any): Promise<void> {
    try {
      console.log('🔗 Terminal: Connecting to wallet...');
      
      // Set connecting flag to prevent duplicate connections
      this.isConnecting = true;
      
      const connected = await device.connect();
      this.connectedWalletDevice = connected;
      
      console.log('✅ Terminal: Connected to wallet!');
      
      // Discover services and characteristics
      await connected.discoverAllServicesAndCharacteristics();
      
      console.log('🔍 Terminal: Discovering characteristics...');
      
      // Get the TapXPay service
      const services = await connected.services();
      const tapxpayService = services.find((s: any) => 
        s.uuid.toLowerCase() === TAPXPAY_SERVICE_UUID.toLowerCase()
      );

      if (!tapxpayService) {
        console.error('❌ Terminal: TapXPay service not found on wallet');
        this.isConnecting = false;
        return;
      }

      // Get characteristics
      const characteristics = await tapxpayService.characteristics();
      const txDetailsChar = characteristics.find((c: any) => 
        c.uuid.toLowerCase() === TX_DETAILS_CHARACTERISTIC_UUID.toLowerCase()
      );

      if (!txDetailsChar) {
        console.error('❌ Terminal: TX Details characteristic not found');
        this.isConnecting = false;
        return;
      }

      // Send transaction details
      if (this.currentTransaction) {
        const txData = JSON.stringify(this.currentTransaction);
        const base64Data = Buffer.from(txData).toString('base64');
        
        console.log('📤 Terminal: Sending transaction details to wallet...');
        console.log('   Data:', txData);
        
        await txDetailsChar.writeWithResponse(base64Data);
        
        console.log('✅ Terminal: Transaction details sent to wallet!');
        
        // Trigger callback
        this.onClientConnectedCallback?.();
      }

      // Listen for payment confirmation
      this.listenForPaymentConfirmation(connected);
      
      // Clear connecting flag after successful connection
      this.isConnecting = false;

    } catch (error: any) {
      console.error('❌ Terminal: Failed to connect to wallet:', error.message);
      this.isConnecting = false;
      this.connectedWalletDevice = null;
    }
  }

  /**
   * Listen for payment confirmation from wallet
   */
  private async listenForPaymentConfirmation(device: any): Promise<void> {
    try {
      console.log('👂 Terminal: Listening for payment confirmation...');

      const services = await device.services();
      const tapxpayService = services.find((s: any) => 
        s.uuid.toLowerCase() === TAPXPAY_SERVICE_UUID.toLowerCase()
      );

      if (!tapxpayService) return;

      const characteristics = await tapxpayService.characteristics();
      const paymentResponseChar = characteristics.find((c: any) => 
        c.uuid.toLowerCase() === PAYMENT_RESPONSE_CHARACTERISTIC_UUID.toLowerCase()
      );

      if (!paymentResponseChar) {
        console.error('❌ Terminal: Payment Response characteristic not found');
        return;
      }

      // Subscribe to notifications - store subscription for cleanup
      this.paymentMonitorSubscription = paymentResponseChar.monitor((error: any, characteristic: any) => {
        if (error) {
          console.error('❌ Terminal: Monitor error:', error.message);
          return;
        }

        if (characteristic?.value) {
          const data = Buffer.from(characteristic.value, 'base64').toString('utf-8');
          console.log('📥 Terminal: Received payment confirmation:', data);

          try {
            const confirmation: PaymentConfirmation = JSON.parse(data);
            this.handlePaymentConfirmation(confirmation);
          } catch (parseError) {
            console.error('❌ Terminal: Failed to parse confirmation:', parseError);
          }
        }
      });

      console.log('✅ Terminal: Monitoring payment confirmations');

    } catch (error: any) {
      console.error('❌ Terminal: Failed to listen for confirmations:', error.message);
    }
  }

  /**
   * Stop advertising and scanning
   */
  async stopAdvertising(): Promise<void> {
    console.log('🛑 Stopping BLE peripheral service...');
    
    try {
      // Stop advertising first
      if (this.isAdvertising) {
        try {
          await BleAdvertiser.stopBroadcast();
          this.isAdvertising = false;
          console.log('  ✅ BLE advertising stopped');
        } catch (error) {
          console.log('  ℹ️ Error stopping advertising (may already be stopped):', error);
          this.isAdvertising = false;
        }
      }

      // Stop scanning for wallet
      this.stopScanningForWallet();

      // Clean up monitoring subscription
      if (this.paymentMonitorSubscription) {
        console.log('  └─ Removing payment monitoring subscription...');
        try {
          this.paymentMonitorSubscription.remove();
          this.paymentMonitorSubscription = null;
        } catch (error) {
          console.log('  ℹ️ Error removing monitor subscription:', error);
          this.paymentMonitorSubscription = null;
        }
      }

      // Disconnect from wallet
      if (this.connectedWalletDevice) {
        try {
          const deviceName = this.connectedWalletDevice.name || this.connectedWalletDevice.id;
          console.log(`  └─ Disconnecting from wallet: ${deviceName}...`);
          await this.connectedWalletDevice.cancelConnection();
          console.log('  ✅ Disconnected from wallet');
        } catch (error) {
          console.log('  ℹ️ Wallet already disconnected or error:', error);
        }
        
        this.connectedWalletDevice = null;
        this.isConnecting = false;
      }

      // Clear transaction
      this.currentTransaction = null;

      console.log('✅ BLE peripheral service stopped completely');
    } catch (error) {
      console.error('❌ Error stopping peripheral service:', error);
      // Still clean up state to prevent issues
      this.isAdvertising = false;
      this.isScanning = false;
      this.isConnecting = false;
      this.connectedWalletDevice = null;
      this.currentTransaction = null;
      this.paymentMonitorSubscription = null;
    }
  }

  /**
   * Setup monitoring for payment responses from wallet
   */
  private setupResponseMonitoring(): void {
    // This would monitor the PAYMENT_RESPONSE_CHARACTERISTIC for wallet confirmations
    console.log('👂 Listening for payment confirmations...');
  }

  /**
   * Send transaction details to connected wallet
   * Called automatically when wallet connects
   * NOTE: This is a legacy method - transaction details are now sent automatically in connectToWallet()
   */
  async sendTransactionDetailsToWallet(): Promise<boolean> {
    if (!this.currentTransaction) {
      console.error('No transaction details to send');
      return false;
    }

    if (!this.connectedWalletDevice) {
      console.warn('⚠️ No wallet connected - transaction details already sent during connection');
      return true; // Return true since details were already sent
    }

    try {
      const jsonData = JSON.stringify(this.currentTransaction);
      console.log('📤 Sending transaction details to wallet:', jsonData);

      // This would write to TX_DETAILS_CHARACTERISTIC
      // The wallet subscribes to this characteristic and receives the data
      // NOTE: Details are already sent in connectToWallet(), so this is redundant

      return true;
    } catch (error) {
      console.error('Failed to send transaction details:', error);
      return false;
    }
  }

  /**
   * Handle payment confirmation from wallet
   */
  handlePaymentConfirmation(confirmation: PaymentConfirmation): void {
    console.log('✅ Received payment confirmation:', confirmation);
    
    if (confirmation.status === 'completed' && confirmation.transactionSignature) {
      console.log(`🎉 Payment completed! TX: ${confirmation.transactionSignature}`);
    }

    this.onPaymentConfirmedCallback?.(confirmation);
  }

  /**
   * Set callback for when client connects
   */
  onClientConnected(callback: () => void): void {
    this.onClientConnectedCallback = callback;
  }

  /**
   * Set callback for payment confirmations
   */
  onPaymentConfirmed(callback: (confirmation: PaymentConfirmation) => void): void {
    this.onPaymentConfirmedCallback = callback;
  }

  /**
   * Get current advertising status
   */
  isCurrentlyAdvertising(): boolean {
    return this.isAdvertising;
  }

  /**
   * Get current transaction details
   */
  getCurrentTransaction(): TransactionDetails | null {
    return this.currentTransaction;
  }

  /**
   * Cleanup
   */
  async destroy(): Promise<void> {
    console.log('🧹 Destroying BLE Peripheral Service...');
    
    try {
      // Stop everything
      await this.stopAdvertising();
      
      // Clear callbacks
      this.onPaymentConfirmedCallback = null;
      this.onClientConnectedCallback = null;
      
      // Destroy manager
      this.manager.destroy();
      
      console.log('✅ BLE Peripheral Service destroyed');
    } catch (error) {
      console.error('❌ Error destroying peripheral service:', error);
    }
  }
}

// Export singleton instance
export default new BLEPeripheralService();

