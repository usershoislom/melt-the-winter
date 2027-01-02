package com.meltwinter.game;

import android.app.Activity;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Consumer;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Islands sold through Google Play. The page (game/shop.js) names the products, this class asks Google for their prices and for what the family has bought,
 * and opens Google's own payment window. Nothing about the child goes to Google. Everything here runs on the main thread.
 */
class Shop {
    private final Activity activity;
    private final Consumer<String> tell;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final BillingClient google;
    private final Map<String, ProductDetails> goods = new HashMap<>();
    private final List<Runnable> waiting = new ArrayList<>();
    private List<String> wanted = new ArrayList<>();
    private boolean joining;
    /** Why Google Play gave no prices, as its own number. */
    private int trouble;

    /** tell gets a JSON object for MeltShell.heard() in the page. */
    Shop(Activity activity, Consumer<String> tell) {
        this.activity = activity;
        this.tell = tell;
        google = BillingClient.newBuilder(activity)
            .setListener((result, list) -> main.post(() -> paid(result, list)))
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    void close() { google.endConnection(); }

    /** The app is in front again: something may have been paid or approved meanwhile. */
    void again() { if (!wanted.isEmpty()) ask(wanted); }

    /** Prices of these products, and what belongs to this Google account. */
    void ask(List<String> ids) {
        wanted = ids;
        joined(() -> {
            if (ids.isEmpty() || !google.isReady()) { owned(google.isReady()); return; }
            List<QueryProductDetailsParams.Product> list = new ArrayList<>();
            for (String id : ids) list.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(ProductType.INAPP).build());
            google.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build(), (result, found) -> main.post(() -> {
                trouble = result.getResponseCode();
                boolean ok = trouble == BillingResponseCode.OK;
                if (ok) { goods.clear(); for (ProductDetails d : found.getProductDetailsList()) goods.put(d.getProductId(), d); } else Log.w("Melt", "prices: " + result);
                owned(ok);
            }));
        });
    }

    void buy(String id) {
        joined(() -> {
            ProductDetails d = goods.get(id);
            ProductDetails.OneTimePurchaseOfferDetails offer = d == null ? null : d.getOneTimePurchaseOfferDetails();
            if (offer == null || !google.isReady() || activity.isFinishing()) { bought("fail", google.isReady() ? BillingResponseCode.ITEM_UNAVAILABLE : trouble); return; }
            BillingFlowParams.ProductDetailsParams.Builder one = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
            if (offer.getOfferToken() != null) one.setOfferToken(offer.getOfferToken());
            BillingResult r = google.launchBillingFlow(activity, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(one.build())).build());
            if (r.getResponseCode() != BillingResponseCode.OK) { Log.w("Melt", "payment: " + r); bought(state(r.getResponseCode()), r.getResponseCode()); }
        });
    }

    private static String state(int code) {
        return code == BillingResponseCode.USER_CANCELED ? "cancel" : code == BillingResponseCode.ITEM_ALREADY_OWNED ? "have" : "fail";
    }

    /** The payment window has closed, or a payment that waited has come through. */
    private void paid(BillingResult result, List<Purchase> list) {
        if (result.getResponseCode() != BillingResponseCode.OK || list == null) { bought(state(result.getResponseCode()), result.getResponseCode()); if (!wanted.isEmpty()) ask(wanted); return; }
        boolean done = false;
        for (Purchase p : list) if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) { done = true; thank(p); }
        bought(done ? "ok" : "pending", 0);
        owned(true);
    }

    /** Google gives the money back after three days unless the app confirms that the islands were opened. */
    private void thank(Purchase p) {
        if (p.isAcknowledged()) return;
        google.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> { if (r.getResponseCode() != BillingResponseCode.OK) Log.w("Melt", "confirm: " + r); });
    }

    private void owned(boolean ok) {
        if (!google.isReady()) { shop(false, false, new HashSet<>(), new HashSet<>()); return; }
        google.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(), (result, list) -> main.post(() -> {
            Set<String> have = new HashSet<>(), pending = new HashSet<>();
            boolean known = result.getResponseCode() == BillingResponseCode.OK;
            if (known) for (Purchase p : list) {
                if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) { have.addAll(p.getProducts()); thank(p); }
                else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) pending.addAll(p.getProducts());
            }
            shop(ok, known, have, pending);
        }));
    }

    private void shop(boolean ok, boolean known, Set<String> have, Set<String> pending) {
        try {
            JSONObject prices = new JSONObject(), sums = new JSONObject();
            String money = "USD";
            for (Map.Entry<String, ProductDetails> e : goods.entrySet()) {
                ProductDetails.OneTimePurchaseOfferDetails offer = e.getValue().getOneTimePurchaseOfferDetails();
                if (offer == null) continue;
                prices.put(e.getKey(), offer.getFormattedPrice());
                sums.put(e.getKey(), offer.getPriceAmountMicros());
                money = offer.getPriceCurrencyCode();
            }
            tell.accept(new JSONObject().put("kind", "shop").put("ok", ok).put("known", known).put("code", ok ? 0 : trouble).put("prices", prices).put("sums", sums).put("money", money).put("owned", new JSONArray(have)).put("pending", new JSONArray(pending)).toString());
        } catch (JSONException e) { Log.e("Melt", "shop", e); }
    }

    private void bought(String state, int code) { tell.accept("{\"kind\":\"buy\",\"state\":\"" + state + "\",\"code\":" + code + "}"); }

    /** Runs the step once Google Play has answered, also when it answered that it is not there: the step looks at isReady(). */
    private void joined(Runnable step) {
        if (google.isReady()) { step.run(); return; }
        waiting.add(step);
        if (joining) return;
        joining = true;
        google.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) { main.post(() -> { trouble = r.getResponseCode(); if (trouble != BillingResponseCode.OK) Log.w("Melt", "Google Play: " + r); go(); }); }
            @Override public void onBillingServiceDisconnected() { main.post(() -> { trouble = BillingResponseCode.SERVICE_DISCONNECTED; go(); }); }
        });
    }

    private void go() {
        joining = false;
        List<Runnable> steps = new ArrayList<>(waiting);
        waiting.clear();
        for (Runnable s : steps) s.run();
    }
}
