package com.tapxpayterminal;

import android.content.Context;
import android.util.Log;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import com.pax.poslink.CommSetting;
import com.pax.poslink.POSLinkAndroid;
import com.pax.poslink.PosLink;
import com.pax.poslink.ProcessTransResult;
import com.pax.poslink.PaymentRequest;
import com.pax.poslink.PaymentResponse;

public class POSLinkModule extends ReactContextBaseJavaModule {
    private static final String TAG = "POSLinkModule";
    
    private PosLink posLink;
    private boolean initialized = false;

    public POSLinkModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return "POSLinkModule";
    }

    @ReactMethod
    public void init(String mode, String ipAddress, String port, Promise promise) {
        try {
            ReactApplicationContext ctx = getReactApplicationContext();
            CommSetting comm = new CommSetting();
            
            // Support AIDL, HTTP, and TCP modes
            String commMode;
            if (mode != null && mode.equalsIgnoreCase("AIDL")) {
                commMode = CommSetting.AIDL;
            } else if (mode != null && mode.equalsIgnoreCase("TCP")) {
                commMode = CommSetting.TCP;
            } else {
                commMode = CommSetting.HTTP;
            }
            comm.setType(commMode);
            
            if (commMode.equals(CommSetting.HTTP) || commMode.equals(CommSetting.TCP)) {
                // Network mode - connect to POSLink service via TCP/HTTP
                comm.setDestIP(ipAddress != null && !ipAddress.isEmpty() ? ipAddress : "192.168.1.1");
                comm.setDestPort(port != null && !port.isEmpty() ? port : "10009");
                comm.setTimeOut("90000"); // 90 second timeout
                Log.d(TAG, "init(): Using " + commMode + " mode - " + comm.getDestIP() + ":" + comm.getDestPort());
            } else {
                // AIDL mode - direct communication (may launch BroadPOS)
                Log.d(TAG, "init(): Using AIDL mode");
            }
            
            POSLinkAndroid.init(ctx, comm);
            try { POSLinkAndroid.initPOSListener(ctx, comm); } catch (Throwable ignore) {}
            posLink = new PosLink(ctx);
            posLink.SetCommSetting(comm);
            initialized = true;

            WritableMap out = Arguments.createMap();
            out.putBoolean("success", true);
            out.putString("mode", commMode);
            if (commMode.equals(CommSetting.HTTP) || commMode.equals(CommSetting.TCP)) {
                out.putString("ip", comm.getDestIP());
                out.putString("port", comm.getDestPort());
            }
            promise.resolve(out);
        } catch (Throwable t) {
            Log.e(TAG, "init() failed: " + t.getMessage(), t);
            initialized = false;
            posLink = null;
            promise.reject("INIT_FAILED", t);
        }
    }

    @ReactMethod
    public void charge(double amountCents, String currency, Promise promise) {
        try {
            if (!initialized || posLink == null) {
                promise.resolve(makeError("SDK not initialized"));
                return;
            }

            long cents = Math.round(amountCents);
            PaymentRequest req = new PaymentRequest();
            req.Amount = Long.toString(cents);
            req.ECRRefNum = "RN-" + System.currentTimeMillis();
            try { req.TransType = req.ParseTransType("SALE"); } catch (Throwable ignore) {}
            try { req.TenderType = req.ParseTenderType("CREDIT"); } catch (Throwable ignore) {}

            boolean setOk = false;
            // Try method via reflection (if present in this POSLink version)
            try {
                java.lang.reflect.Method m = posLink.getClass().getMethod("SetPaymentRequest", PaymentRequest.class);
                if (m != null) {
                    m.invoke(posLink, req);
                    setOk = true;
                }
            } catch (Throwable ignore) {}
            // Fallback: try public field assignment
            if (!setOk) {
                try {
                    java.lang.reflect.Field f = posLink.getClass().getField("PaymentRequest");
                    f.setAccessible(true);
                    f.set(posLink, req);
                    setOk = true;
                } catch (Throwable ignore) {}
            }
            if (!setOk) {
                promise.resolve(makeError("Unable to set PaymentRequest on PosLink"));
                return;
            }

            ProcessTransResult rc = posLink.ProcessTrans();

            WritableMap out = Arguments.createMap();
            PaymentResponse resp = null;
            try { resp = posLink.PaymentResponse; } catch (Throwable ignore) {}

            // Populate all available fields from PaymentResponse
            if (resp != null) {
                try {
                    java.lang.reflect.Field[] fields = resp.getClass().getFields();
                    for (java.lang.reflect.Field f : fields) {
                        f.setAccessible(true);
                        Object v = f.get(resp);
                        if (v != null) {
                            out.putString(f.getName(), String.valueOf(v));
                        }
                    }
                } catch (Throwable ignore) {}
            }

            // Derive result status fields
            String code = null;
            if (resp != null && resp.ResultCode != null) {
                code = resp.ResultCode;
            } else if (rc != null) {
                code = String.valueOf(rc.Code);
            } else {
                code = "UNKNOWN";
            }
            boolean ok = "000000".equals(code) || (rc != null && !"ERROR".equalsIgnoreCase(String.valueOf(rc.Code)));
            out.putBoolean("success", ok);
            out.putString("code", code);
            if (resp != null && resp.Message != null) {
                out.putString("message", resp.Message);
            }

            promise.resolve(out);
        } catch (Throwable t) {
            Log.e(TAG, "charge() failed: " + t.getMessage(), t);
            promise.resolve(makeError(t.getMessage()));
        }
    }

    @ReactMethod
    public void chargeContactless(double amountCents, String currency, Promise promise) {
        try {
            if (!initialized || posLink == null) {
                promise.resolve(makeError("SDK not initialized"));
                return;
            }

            long cents = Math.round(amountCents);
            PaymentRequest req = new PaymentRequest();
            req.Amount = Long.toString(cents);
            req.ECRRefNum = "RN-" + System.currentTimeMillis();
            
            // Set transaction type to SALE
            try { req.TransType = req.ParseTransType("SALE"); } catch (Throwable ignore) {}
            
            // Set tender type to CREDIT
            try { req.TenderType = req.ParseTenderType("CREDIT"); } catch (Throwable ignore) {}
            
            // Note: Contactless mode is typically the default on PAX terminals
            // The terminal will prompt for tap/insert/swipe based on card capabilities

            boolean setOk = false;
            try {
                java.lang.reflect.Method m = posLink.getClass().getMethod("SetPaymentRequest", PaymentRequest.class);
                if (m != null) {
                    m.invoke(posLink, req);
                    setOk = true;
                }
            } catch (Throwable ignore) {}
            if (!setOk) {
                try {
                    java.lang.reflect.Field f = posLink.getClass().getField("PaymentRequest");
                    f.setAccessible(true);
                    f.set(posLink, req);
                    setOk = true;
                } catch (Throwable ignore) {}
            }
            if (!setOk) {
                promise.resolve(makeError("Unable to set PaymentRequest on PosLink"));
                return;
            }

            Log.d(TAG, "chargeContactless: Sending payment request - Amount: " + cents + " cents, ECRRefNum: " + req.ECRRefNum);
            Log.d(TAG, "chargeContactless: TransType: " + req.TransType + ", TenderType: " + req.TenderType);
            
            ProcessTransResult rc = posLink.ProcessTrans();
            
            if (rc != null) {
                Log.d(TAG, "chargeContactless: ProcessTransResult - Code: " + rc.Code);
            } else {
                Log.w(TAG, "chargeContactless: ProcessTransResult is null");
            }

            WritableMap out = Arguments.createMap();
            PaymentResponse resp = null;
            try { resp = posLink.PaymentResponse; } catch (Throwable ignore) {}

            if (resp != null) {
                Log.d(TAG, "chargeContactless: Response - ResultCode: " + resp.ResultCode + ", Message: " + resp.Message);
                try {
                    java.lang.reflect.Field[] fields = resp.getClass().getFields();
                    for (java.lang.reflect.Field f : fields) {
                        f.setAccessible(true);
                        Object v = f.get(resp);
                        if (v != null) {
                            out.putString(f.getName(), String.valueOf(v));
                        }
                    }
                } catch (Throwable ignore) {}
            } else {
                Log.w(TAG, "chargeContactless: PaymentResponse is null");
            }

            String code = null;
            String message = null;
            
            if (resp != null && resp.ResultCode != null) {
                code = resp.ResultCode;
                message = resp.Message;
            } else if (rc != null) {
                code = String.valueOf(rc.Code);
                message = "ProcessTransResult code: " + rc.Code;
            } else {
                code = "UNKNOWN";
                message = "No response from terminal";
            }
            
            boolean ok = "000000".equals(code) || "OK".equalsIgnoreCase(code);
            out.putBoolean("success", ok);
            out.putString("code", code);
            out.putString("message", message != null ? message : "Transaction " + (ok ? "approved" : "declined"));
            
            // Add ProcessTransResult details for debugging
            if (rc != null) {
                out.putString("rcCode", String.valueOf(rc.Code));
            }
            
            Log.d(TAG, "chargeContactless: Final result - success: " + ok + ", code: " + code + ", message: " + message);

            promise.resolve(out);
        } catch (Throwable t) {
            Log.e(TAG, "chargeContactless() failed: " + t.getMessage(), t);
            promise.resolve(makeError(t.getMessage()));
        }
    }

    // Note: Manual card entry not supported in this POSLink SDK version
    // The chargeWithCard method has been removed as the SDK doesn't expose
    // the necessary fields (CardNumber, ExpDate, CVV, etc.)
    // Use chargeContactless() or charge() for terminal-based card acceptance

    @ReactMethod
    public void testConnection(Promise promise) {
        try {
            WritableMap out = Arguments.createMap();
            out.putBoolean("initialized", initialized);
            out.putBoolean("posLinkNotNull", posLink != null);
            
            if (initialized && posLink != null) {
                // Try to get comm settings
                try {
                    CommSetting comm = posLink.GetCommSetting();
                    if (comm != null) {
                        out.putString("commType", comm.getType());
                        out.putString("destIP", comm.getDestIP());
                        out.putString("destPort", comm.getDestPort());
                        out.putString("timeout", comm.getTimeOut());
                    }
                } catch (Throwable t) {
                    out.putString("commError", t.getMessage());
                }
            }
            
            promise.resolve(out);
        } catch (Throwable t) {
            Log.e(TAG, "testConnection() error: " + t.getMessage());
            promise.reject("TEST_FAILED", t);
        }
    }

    @ReactMethod
    public void getTerminalInfo(Promise promise) {
        try {
            WritableMap out = Arguments.createMap();
            
            // Try to get serial number from PAX device
            String serial = tryGetVar("SN");
            if (serial == null) serial = tryGetVar("SERIAL");
            if (serial == null) serial = tryGetVar("SerialNumber");
            
            // Try to get MID from PAX device
            String mid = tryGetVar("MID");
            
            // Return actual values or empty strings
            if (serial != null && !serial.trim().isEmpty()) {
                out.putString("serialNumber", serial);
            } else {
                out.putString("serialNumber", "");
            }
            
            if (mid != null && !mid.trim().isEmpty()) {
                out.putString("mid", mid);
            } else {
                out.putString("mid", "");
            }
            
            Log.d(TAG, "getTerminalInfo(): SN=" + (serial != null ? serial : "(not available)") + 
                       ", MID=" + (mid != null ? mid : "(not available)"));
            promise.resolve(out);
        } catch (Throwable t) {
            Log.e(TAG, "getTerminalInfo() error: " + t.getMessage());
            WritableMap out = Arguments.createMap();
            out.putString("serialNumber", "");
            out.putString("mid", "");
            promise.resolve(out);
        }
    }

    private String tryGetVar(String key) {
        try {
            // POSLinkAndroid static GetVar(String)
            try {
                Class<?> cls = Class.forName("com.pax.poslink.POSLinkAndroid");
                for (java.lang.reflect.Method m : cls.getMethods()) {
                    String name = m.getName();
                    if (!name.equalsIgnoreCase("GetVar") && !name.equalsIgnoreCase("getVar")) continue;
                    Class<?>[] pts = m.getParameterTypes();
                    // GetVar(String)
                    if (pts.length == 1 && pts[0] == String.class) {
                        Object v = m.invoke(null, key);
                        if (v != null) return String.valueOf(v);
                    }
                    // GetVar(Context, String)
                    if (pts.length == 2 && Context.class.isAssignableFrom(pts[0]) && pts[1] == String.class) {
                        Object v = m.invoke(null, getReactApplicationContext(), key);
                        if (v != null) return String.valueOf(v);
                    }
                }
            } catch (Throwable ignore) {}

            // Instance GetVar on PosLink if available
            if (posLink != null) {
                try {
                    for (java.lang.reflect.Method m : posLink.getClass().getMethods()) {
                        String name = m.getName();
                        if (!name.equalsIgnoreCase("GetVar") && !name.equalsIgnoreCase("getVar")) continue;
                        Class<?>[] pts = m.getParameterTypes();
                        if (pts.length == 1 && pts[0] == String.class) {
                            Object v = m.invoke(posLink, key);
                            if (v != null) return String.valueOf(v);
                        }
                        if (pts.length == 2 && Context.class.isAssignableFrom(pts[0]) && pts[1] == String.class) {
                            Object v = m.invoke(posLink, getReactApplicationContext(), key);
                            if (v != null) return String.valueOf(v);
                        }
                    }
                } catch (Throwable ignore) {}
            }
        } catch (Throwable ignore) {}
        return null;
    }

    private WritableMap makeError(String message) {
        WritableMap m = Arguments.createMap();
        m.putBoolean("success", false);
        m.putString("message", message);
        return m;
    }
}

