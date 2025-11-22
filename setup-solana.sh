#!/bin/bash

echo "🚀 Setting up Solana transaction support for TapXPay Terminal..."
echo ""

# Change to Terminal directory
cd apps/TapXPayTerminal

echo "📦 Installing Solana dependencies..."
npm install @solana/web3.js@^1.95.8 @solana/spl-token@^0.4.8 bs58@^6.0.0

echo ""
echo "✅ Dependencies installed!"
echo ""
echo "📝 Next steps:"
echo ""
echo "1. Update CryptoScreen.tsx with the code from QUICK_INTEGRATION.md"
echo "2. Add your test wallet address"
echo "3. Run: npm run android"
echo "4. Test the flow with the App Clip"
echo ""
echo "📚 Documentation created:"
echo "   - QUICK_INTEGRATION.md - Step-by-step integration guide"
echo "   - TERMINAL_TRANSACTION_UPDATE.md - Complete technical guide"
echo ""
echo "🔗 Files created:"
echo "   - src/services/SolanaTransactionBuilder.ts - Transaction builder"
echo ""
echo "Happy coding! 🎉"

