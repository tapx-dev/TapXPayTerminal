/**
 * Solana Transaction Builder for React Native
 * Builds and serializes USDC transfer transactions on Solana Devnet
 * 
 * Based on Solana Mobile documentation:
 * https://docs.solanamobile.com/react-native/building_transactions
 */

import {
    createTransferInstruction,
    getAssociatedTokenAddress,
    TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import {
    Connection,
    PublicKey,
    Transaction,
} from '@solana/web3.js';

// Solana Devnet configuration
const RPC_ENDPOINT = 'https://api.devnet.solana.com';
const USDC_MINT_ADDRESS = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'; // Devnet USDC
const MERCHANT_WALLET = '6Ugs7awwzbmp9omXDjeF56DyaypnXf6Gjnv7tAjrondN';

// Create connection - Solana Mobile recommended configuration
const connection = new Connection(RPC_ENDPOINT, 'confirmed');

console.log('🔗 Solana Connection initialized:', RPC_ENDPOINT);
console.log('   Commitment: confirmed');

export interface TransactionDetails {
  amount: string;
  customerWallet: string;
  invoice: string;
}

/**
 * Test RPC connection
 */
export async function testRpcConnection(): Promise<boolean> {
  try {
    console.log('🔍 Testing Solana RPC connection...');
    console.log('   Endpoint:', RPC_ENDPOINT);
    
    // First, test raw fetch to verify network connectivity
    console.log('   Testing raw fetch first...');
    try {
      const rawResponse = await fetch(RPC_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getVersion',
          params: [],
        }),
      });
      
      console.log('   Raw fetch response status:', rawResponse.status);
      const rawData = await rawResponse.json();
      console.log('   Raw fetch response data:', rawData);
      
      if (rawData.result) {
        console.log('✅ RPC connection successful via raw fetch!');
        console.log('   Solana version:', rawData.result['solana-core']);
        return true;
      }
    } catch (fetchError) {
      console.error('❌ Raw fetch failed:', fetchError);
      throw fetchError;
    }
    
    // If raw fetch works, try with Connection class
    console.log('   Now testing with Connection class...');
    const version = await connection.getVersion();
    console.log('✅ RPC connection successful with Connection class!');
    console.log('   Solana version:', version['solana-core']);
    
    return true;
  } catch (error) {
    console.error('❌ RPC connection failed:', error);
    if (error instanceof Error) {
      console.error('   Error message:', error.message);
    }
    return false;
  }
}

/**
 * Build and serialize a USDC transfer transaction
 * 
 * Following Solana Mobile best practices:
 * https://docs.solanamobile.com/react-native/building_transactions
 * 
 * @param details Transaction details (amount, customer wallet, invoice)
 * @returns Base64-encoded serialized transaction (legacy format for compatibility)
 */
export async function buildUSDCTransferTransaction(
  details: TransactionDetails
): Promise<string> {
  try {
    console.log('🏗️ Building USDC transfer transaction...');
    console.log('   From:', details.customerWallet);
    console.log('   To:', MERCHANT_WALLET);
    console.log('   Amount:', details.amount, 'USDC');
    console.log('   Invoice:', details.invoice);

    // Parse addresses
    const customerPubkey = new PublicKey(details.customerWallet);
    const merchantPubkey = new PublicKey(MERCHANT_WALLET);
    const usdcMint = new PublicKey(USDC_MINT_ADDRESS);

    // Get associated token accounts
    console.log('📝 Getting token accounts...');
    const customerTokenAccount = await getAssociatedTokenAddress(
      usdcMint,
      customerPubkey
    );
    const merchantTokenAccount = await getAssociatedTokenAddress(
      usdcMint,
      merchantPubkey
    );

    console.log('   Customer token account:', customerTokenAccount.toBase58());
    console.log('   Merchant token account:', merchantTokenAccount.toBase58());

    // Convert amount to lamports (USDC has 6 decimals)
    const amountFloat = parseFloat(details.amount);
    const amountLamports = Math.floor(amountFloat * 1_000_000);
    console.log('   Amount in lamports:', amountLamports);

    // Get recent blockhash
    console.log('⏳ Getting recent blockhash...');
    const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed');
    console.log('   Blockhash:', blockhash);
    console.log('   Last valid block height:', lastValidBlockHeight);

    // Create transaction
    console.log('📦 Creating transaction...');
    const transaction = new Transaction({
      recentBlockhash: blockhash,
      feePayer: customerPubkey,
    });

    // Add transfer instruction
    const transferInstruction = createTransferInstruction(
      customerTokenAccount,
      merchantTokenAccount,
      customerPubkey,
      amountLamports,
      [],
      TOKEN_PROGRAM_ID
    );

    transaction.add(transferInstruction);

    console.log('✅ Transaction created successfully');
    console.log('   Instructions:', transaction.instructions.length);

    // Serialize transaction (requireAllSignatures: false because customer hasn't signed yet)
    console.log('📤 Serializing transaction...');
    const serializedTransaction = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });

    // Encode as base64 (Phantom expects base64)
    const base64Transaction = serializedTransaction.toString('base64');
    
    console.log('✅ Transaction serialized successfully');
    console.log('   Size:', serializedTransaction.length, 'bytes');
    console.log('   Base64 (first 50 chars):', base64Transaction.substring(0, 50) + '...');

    return base64Transaction;
  } catch (error) {
    console.error('❌ Failed to create transaction:', error);
    if (error instanceof Error) {
      console.error('   Error message:', error.message);
      console.error('   Error stack:', error.stack);
    }
    throw new Error(`Transaction creation failed: ${error}`);
  }
}

/**
 * Verify a transaction signature on-chain
 * 
 * @param signature Transaction signature to verify
 * @returns True if transaction was successful
 */
export async function verifyTransaction(signature: string): Promise<boolean> {
  try {
    console.log('🔍 Verifying transaction:', signature);
    
    const result = await connection.getSignatureStatus(signature, {
      searchTransactionHistory: true,
    });

    if (!result || !result.value) {
      console.log('⚠️ Transaction not found yet');
      return false;
    }

    if (result.value.err) {
      console.error('❌ Transaction failed:', result.value.err);
      return false;
    }

    console.log('✅ Transaction successful!');
    console.log('   Confirmation status:', result.value.confirmationStatus);
    return true;
  } catch (error) {
    console.error('❌ Failed to verify transaction:', error);
    return false;
  }
}

export const SolanaTransactionBuilder = {
  testRpcConnection,
  buildUSDCTransferTransaction,
  verifyTransaction,
};
