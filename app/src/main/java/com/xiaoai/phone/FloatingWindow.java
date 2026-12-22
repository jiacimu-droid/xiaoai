package com.xiaoai.phone;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.Point;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.InputFilter;
import android.text.TextUtils;
import android.util.Base64;
import android.util.Log;
import android.util.LruCache;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewConfiguration;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.view.WindowMetrics;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.WebView;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONObject;

/** Native floating conversation backed by the Activity's existing WebView session. */
final class FloatingWindow {
    private static final String TAG = "XiaoAiFloating";
    private static final int INK = 0xff372d41;
    private static final int ACCENT = 0xff74546c;
    private static final int SOFT = 0xffeee2ed;

    private final Activity host;
    private final WebView web;
    private final WindowManager wm;
    private final InputMethodManager ime;
    private final SharedPreferences prefs;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private final LruCache<String, String> drafts = new LruCache<>(8);
    private final Runnable fadeCaption = this::fadeCaption;
    private View attached;
    private WindowManager.LayoutParams params;
    private Panel panel;
    private ImageView ballAvatar;
    private TextView ballInitial;
    private TextView caption;
    private WindowManager.LayoutParams captionParams;
    private boolean background, ballOnLeft;
    private int ballY = -1, panelX = -1, panelY = -1;
    private String captionText = "";
    private String sendingKey = "";
    private long sendSequence;

    FloatingWindow(Activity host, WebView web) {
        this.host = host;
        this.web = web;
        wm = host.getSystemService(WindowManager.class);
        ime = host.getSystemService(InputMethodManager.class);
        prefs = host.getSharedPreferences("floating_window", Activity.MODE_PRIVATE);
    }

    private boolean enabled() { return prefs.getBoolean("enabled", false); }
    private boolean granted() { return Settings.canDrawOverlays(host); }
    private boolean captionsEnabled() { return prefs.getBoolean("captions_enabled", true); }

    JSONObject status() {
        return PhoneService.json("ok", true, "enabled", enabled(), "granted", granted(),
                "captions", captionsEnabled());
    }

    JSONObject setCaptionsEnabled(boolean on) {
        prefs.edit().putBoolean("captions_enabled", on).apply();
        if (!on) resetCaption();
        syncWeb();
        return status();
    }

    JSONObject toggle(boolean on) {
        prefs.edit().putBoolean("enabled", on).apply();
        if (!on) {
            remove();
            syncWeb();
            host.stopService(new Intent(host, FloatingSessionService.class));
            return PhoneService.json("ok", true, "why", "浮窗已关闭");
        }
        if (!granted()) {
            try {
                host.startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                        Uri.parse("package:" + host.getPackageName())));
            } catch (RuntimeException error) {
                return PhoneService.json("ok", false, "why", "请在系统设置允许小爱机显示在其他应用上层");
            }
            return PhoneService.json("ok", true, "why", "请允许显示在其他应用上层，返回小爱机后生效");
        }
        syncWeb();
        refreshService();
        return PhoneService.json("ok", true, "why", "已开启，切换到其他应用即可看到浮球");
    }

    void refreshService() {
        if (!enabled() || !granted()) return;
        try {
            host.startForegroundService(new Intent(host, FloatingSessionService.class));
        } catch (RuntimeException error) {
            Log.w(TAG, "Foreground service unavailable", error);
        }
    }

    void onResume() {
        background = false;
        resetCaption();
        remove();
        syncWeb();
        if (enabled() && granted()) refreshService();
        else host.stopService(new Intent(host, FloatingSessionService.class));
    }

    void onBackground() {
        background = true;
        if (enabled() && granted()) showBall();
    }

    void onConfigurationChanged() {
        if (attached == null) return;
        boolean wasExpanded = panel != null;
        remove();
        if (wasExpanded) showPanel();
        else showBall();
    }

    void onPageStarted() {
        resetCaption();
        sendingKey = "";sendSequence++;
        if (panel != null) panel.bind(new JSONObject());
        if (ballAvatar != null) bindBall(new JSONObject());
    }

    void syncWeb() {
        String mode = attached == null ? "" : panel == null ? "ball" : "panel";
        boolean allowed = enabled() && granted() && captionsEnabled();
        boolean localConversion = allowed && Build.VERSION.SDK_INT >= 29 && CaptionChinese.converter != null;
        web.evaluateJavascript("window.XaFloating?.setMode(" + JSONObject.quote(mode)
                + "," + allowed + "," + localConversion + ")", null);
    }

    // Isolate the ICU API from Android releases that do not provide it.
    private static final class CaptionChinese {
        private static final android.icu.text.Transliterator converter = create();

        private static android.icu.text.Transliterator create() {
            try {
                return android.icu.text.Transliterator.getInstance("Traditional-Simplified");
            } catch (IllegalArgumentException error) {
                Log.w(TAG, "System Chinese character conversion unavailable", error);
                return null;
            }
        }
    }

    void close() {
        background = false;
        resetCaption();
        remove();
        host.stopService(new Intent(host, FloatingSessionService.class));
    }

    void onWebEvent(String event, JSONObject data) {
        if ("floating_state".equals(event)) {
            if (panel != null) panel.bind(data);
            if (ballAvatar != null) bindBall(data);
            return;
        }
        String text = data.optString("text");
        if (!captionsEnabled() || text.isEmpty()) {
            resetCaption();
            return;
        }
        // Use a complete snapshot so an expired placeholder never blocks a late translation.
        ui.removeCallbacks(fadeCaption);
        if (captionText.isEmpty()) removeCaptionView();
        captionText = data.optBoolean("simplify") && Build.VERSION.SDK_INT >= 29
                && CaptionChinese.converter != null ? CaptionChinese.converter.transliterate(text).replace('妳', '你') : text;
        updateCaption();
        if (!data.isNull("remaining")) {
            ui.postDelayed(fadeCaption, clamp(data.optInt("remaining"), 0, "chat_reply".equals(data.optString("kind")) ? 10000 : 3500));
        }
    }

    private int dp(float value) {
        return Math.round(value * host.getResources().getDisplayMetrics().density);
    }

    private static int clamp(int value, int lower, int upper) {
        return Math.max(lower, Math.min(value, upper));
    }

    private Rect safeBounds() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowMetrics metrics = wm.getMaximumWindowMetrics();
            Rect bounds = metrics.getBounds();
            android.graphics.Insets safe = metrics.getWindowInsets().getInsetsIgnoringVisibility(
                    WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            return new Rect(safe.left, safe.top, bounds.width() - safe.right, bounds.height() - safe.bottom);
        }
        Point screen = new Point();
        wm.getDefaultDisplay().getRealSize(screen);
        return new Rect(0, dp(24), screen.x, screen.y - dp(32));
    }

    private GradientDrawable surface(int color, int radius) {
        GradientDrawable drawable = new GradientDrawable();
        drawable.setColor(color);
        drawable.setCornerRadius(dp(radius));
        return drawable;
    }

    private TextView label(String value, int size) {
        TextView text = new TextView(host);
        text.setText(value);
        text.setTextSize(size);
        text.setTextColor(INK);
        text.setGravity(Gravity.CENTER);
        return text;
    }

    private TextView control(String value, String description, int size) {
        TextView button = label(value, size);
        button.setContentDescription(description);
        android.util.TypedValue ripple = new android.util.TypedValue();
        host.getTheme().resolveAttribute(android.R.attr.selectableItemBackgroundBorderless, ripple, true);
        if (ripple.resourceId != 0) button.setForeground(host.getDrawable(ripple.resourceId));
        return button;
    }

    private WindowManager.LayoutParams layout(int width, int height) {
        int flags = WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN
                | WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL
                | WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
        WindowManager.LayoutParams p = new WindowManager.LayoutParams(width, height,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY, flags, PixelFormat.TRANSLUCENT);
        p.gravity = Gravity.TOP | Gravity.LEFT;
        p.softInputMode = WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE
                | WindowManager.LayoutParams.SOFT_INPUT_STATE_UNCHANGED;
        if (Build.VERSION.SDK_INT >= 30) p.setFitInsetsTypes(0);
        return p;
    }

    private void removeView(View view) {
        try { wm.removeViewImmediate(view); }
        catch (IllegalArgumentException ignored) { /* Window already detached. */ }
    }

    private void remove() {
        removeCaptionView();
        if (panel != null) {
            panel.saveDraft();
            panel.endTyping();
        }
        if (attached != null) removeView(attached);
        attached = null;
        params = null;
        panel = null;
        ballAvatar = null;
        ballInitial = null;
    }

    private boolean add(View view, WindowManager.LayoutParams next) {
        if (!background || !enabled() || !granted()) return false;
        try {
            wm.addView(view, next);
            attached = view;
            params = next;
            return true;
        } catch (RuntimeException error) {
            Log.w(TAG, "Overlay unavailable", error);
            return false;
        }
    }

    private boolean updateWindow(View view, WindowManager.LayoutParams next) {
        try {
            wm.updateViewLayout(view, next);
            return true;
        } catch (RuntimeException error) {
            Log.w(TAG, "Overlay update failed", error);
            return false;
        }
    }

    private void showBall() {
        if (attached != null) return;
        int size = dp(48);
        FrameLayout ball = new FrameLayout(host);
        ball.setContentDescription("打开小爱机聊天浮窗");
        ball.setBackground(surface(0xfff0dce9, 24));
        ball.setClipToOutline(true);
        ball.setElevation(dp(4));
        ballInitial = label("爱", 20);
        ball.addView(ballInitial, new FrameLayout.LayoutParams(-1, -1));
        ballAvatar = new ImageView(host);
        ballAvatar.setScaleType(ImageView.ScaleType.CENTER_CROP);
        ballAvatar.setVisibility(View.GONE);
        ball.addView(ballAvatar, new FrameLayout.LayoutParams(-1, -1));
        WindowManager.LayoutParams next = layout(size, size);
        Rect bounds = safeBounds();
        next.x = ballOnLeft ? bounds.left + dp(4) : bounds.right - size - dp(4);
        next.y = clamp(ballY < 0 ? bounds.centerY() - bounds.height() / 6 : ballY,
                bounds.top, bounds.bottom - size);
        ball.setOnClickListener(view -> { remove(); showPanel(); });
        dragFrom(ball, false);
        if (add(ball, next)) updateCaption();
        syncWeb();
    }

    private void bindBall(JSONObject state) {
        if (ballAvatar == null || ballInitial == null) return;
        String name = state.optString("name", "小爱机");
        ballInitial.setText(name.isEmpty() || "小爱机".equals(name) ? "爱" : name.substring(0, name.offsetByCodePoints(0, 1)));
        ballAvatar.setImageDrawable(null);
        ballAvatar.setVisibility(View.GONE);
        String data = state.optString("avatar");
        if (data.isEmpty() || data.length() > 100000) return;
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            android.graphics.Bitmap bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
            if (bitmap != null) {
                ballAvatar.setImageBitmap(bitmap);
                ballAvatar.setVisibility(View.VISIBLE);
            }
        } catch (IllegalArgumentException ignored) { /* Keep the character initial. */ }
    }

    private void showPanel() {
        if (attached != null) return;
        Rect bounds = safeBounds();
        int width = Math.min(bounds.width() - dp(12), dp(272));
        int height = Math.min(bounds.height(), dp(184));
        Panel next = new Panel();
        WindowManager.LayoutParams nextParams = layout(width, height);
        nextParams.x = clamp(panelX < 0 ? bounds.centerX() - width / 2 : panelX,
                bounds.left, bounds.right - width);
        nextParams.y = clamp(panelY < 0 ? bounds.top + (bounds.height() - height) / 3 : panelY,
                bounds.top, bounds.bottom - height);
        if (!add(next, nextParams)) {
            showBall();
            return;
        }
        panel = next;
        updateCaption();
        syncWeb();
    }

    private void openFull() {
        remove();
        syncWeb();
        try {
            host.startActivity(new Intent(host, MainActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP));
        } catch (RuntimeException error) {
            showBall();
        }
    }

    private void dragFrom(View handle, boolean isPanel) {
        handle.setOnTouchListener(new View.OnTouchListener() {
            final int slop = ViewConfiguration.get(host).getScaledTouchSlop();
            float startX, startY;
            int originX, originY;
            boolean dragged;

            @Override public boolean onTouch(View view, MotionEvent event) {
                if (params == null) return false;
                switch (event.getActionMasked()) {
                    case MotionEvent.ACTION_DOWN:
                        startX = event.getRawX();
                        startY = event.getRawY();
                        originX = params.x;
                        originY = params.y;
                        dragged = false;
                        return true;
                    case MotionEvent.ACTION_MOVE:
                        int dx = Math.round(event.getRawX() - startX);
                        int dy = Math.round(event.getRawY() - startY);
                        dragged |= Math.abs(dx) > slop || Math.abs(dy) > slop;
                        if (dragged) {
                            Rect bounds = safeBounds();
                            int bottom = isPanel ? panel.visibleBottom(bounds) : bounds.bottom;
                            params.x = clamp(originX + dx, bounds.left, bounds.right - params.width);
                            params.y = clamp(originY + dy, bounds.top, bottom - params.height);
                            if (isPanel) {
                                panelX = params.x;
                                panelY = params.y;
                            }
                            updateWindow(attached, params);
                            updateCaption();
                        }
                        return true;
                    case MotionEvent.ACTION_UP:
                    case MotionEvent.ACTION_CANCEL:
                        if (dragged && !isPanel) {
                            Rect bounds = safeBounds();
                            ballOnLeft = params.x + params.width / 2 < bounds.centerX();
                            ballY = params.y;
                            params.x = ballOnLeft ? bounds.left + dp(4) : bounds.right - params.width - dp(4);
                            updateWindow(attached, params);
                            updateCaption();
                        } else if (!dragged && event.getActionMasked() == MotionEvent.ACTION_UP) {
                            view.performClick();
                        }
                        return true;
                    default:
                        return true;
                }
            }
        });
    }

    private void removeCaptionView() {
        if (caption == null) return;
        caption.animate().cancel();
        removeView(caption);
        caption = null;
        captionParams = null;
    }

    private void resetCaption() {
        ui.removeCallbacks(fadeCaption);
        captionText = "";
        removeCaptionView();
    }

    private void fadeCaption() {
        captionText = "";
        TextView fading = caption;
        if (fading != null) fading.animate().alpha(0f).setDuration(200).withEndAction(() -> {
            if (caption == fading) removeCaptionView();
        }).start();
    }

    private void updateCaption() {
        if (attached == null || captionText.isEmpty()) return;
        if (caption == null) {
            caption = label("", 13);
            caption.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
            caption.setTextColor(Color.WHITE);
            caption.setMaxLines(4);
            caption.setEllipsize(TextUtils.TruncateAt.END);
            caption.setPadding(dp(10), dp(10), dp(10), dp(10));
            caption.setBackground(surface(0xff241b2b, 14));
        }
        if (!TextUtils.equals(caption.getText(), captionText)) {
            caption.setText(captionText);
            caption.setAlpha(0.65f);
            caption.animate().alpha(1f).setDuration(140).start();
        }
        Rect bounds = safeBounds();
        if (panel != null) bounds.bottom = panel.visibleBottom(bounds);
        int gap = dp(8);
        boolean anchorOnLeft = params.x + params.width / 2 < bounds.centerX();
        int beside = anchorOnLeft ? bounds.right - (params.x + params.width) - gap
                : params.x - bounds.left - gap;
        boolean fitsBeside = beside >= dp(112);
        int maxWidth = Math.min(dp(200), fitsBeside ? beside : bounds.width());
        caption.measure(View.MeasureSpec.makeMeasureSpec(maxWidth, View.MeasureSpec.AT_MOST),
                View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED));
        int width = caption.getMeasuredWidth(), height = caption.getMeasuredHeight();
        int x = fitsBeside ? (anchorOnLeft ? params.x + params.width + gap : params.x - width - gap)
                : params.x + (params.width - width) / 2;
        int y = fitsBeside ? params.y : params.y - height - gap;
        if (!fitsBeside && y < bounds.top) y = params.y + params.height + gap;
        boolean first = captionParams == null;
        if (first) {
            captionParams = layout(width, height);
            captionParams.flags |= WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE;
            // Android 12+ only passes touches through sufficiently translucent system overlays.
            captionParams.alpha = 0.8f;
        }
        captionParams.width = width;
        captionParams.height = height;
        captionParams.x = clamp(x, bounds.left, bounds.right - width);
        captionParams.y = clamp(y, bounds.top, bounds.bottom - height);
        try {
            if (first) wm.addView(caption, captionParams);
            else updateWindow(caption, captionParams);
        } catch (RuntimeException error) {
            Log.w(TAG, "Caption overlay unavailable", error);
            removeCaptionView();
        }
    }

    private final class Panel extends LinearLayout {
        private final TextView title, initials, message, send;
        private final ImageView avatar;
        private final ScrollView messages;
        private final EditText input;
        private String key = "", replyId = "", avatarData = "";
        private boolean writable, busy, typing, imeWasVisible;
        private boolean showKeyboardOnFocus;

        Panel() {
            super(host);
            setOrientation(VERTICAL);
            setBackground(surface(0xf9fcf6fa, 18));
            setClipToOutline(true);
            setElevation(dp(8));
            setFocusableInTouchMode(true);
            setDescendantFocusability(FOCUS_BEFORE_DESCENDANTS);

            LinearLayout header = new LinearLayout(host);
            header.setGravity(Gravity.CENTER_VERTICAL);
            header.setPadding(dp(10), 0, dp(2), 0);
            FrameLayout portrait = new FrameLayout(host);
            portrait.setBackground(surface(SOFT, 13));
            portrait.setClipToOutline(true);
            initials = label("爱", 13);
            portrait.addView(initials, new FrameLayout.LayoutParams(-1, -1));
            avatar = new ImageView(host);
            avatar.setScaleType(ImageView.ScaleType.CENTER_CROP);
            portrait.addView(avatar, new FrameLayout.LayoutParams(-1, -1));
            header.addView(portrait, new LinearLayout.LayoutParams(dp(26), dp(26)));
            title = label("小爱机", 14);
            title.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
            title.setPadding(dp(8), 0, 0, 0);
            title.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            title.setSingleLine();
            title.setEllipsize(TextUtils.TruncateAt.END);
            header.addView(title, new LinearLayout.LayoutParams(0, -1, 1));
            TextView full = control("⤢", "返回完整窗口", 20);
            full.setOnClickListener(view -> openFull());
            header.addView(full, new LinearLayout.LayoutParams(dp(42), -1));
            TextView minimize = control("−", "收起为悬浮球，拖动可移动", 22);
            minimize.setOnClickListener(view -> { remove(); showBall(); });
            header.addView(minimize, new LinearLayout.LayoutParams(dp(42), -1));
            dragFrom(header, true);
            dragFrom(minimize, true);
            addView(header, new LinearLayout.LayoutParams(-1, dp(42)));

            messages = new ScrollView(host);
            messages.setFillViewport(true);
            messages.setFocusable(false);
            messages.setPadding(dp(8), 0, dp(8), 0);
            message = label("正在连接聊天…", 14);
            message.setGravity(Gravity.TOP | Gravity.START);
            message.setPadding(dp(10), dp(6), dp(10), dp(6));
            message.setBackground(surface(0xfff6eef5, 12));
            messages.addView(message, new ScrollView.LayoutParams(-1, -2));
            addView(messages, new LinearLayout.LayoutParams(-1, 0, 1f));

            LinearLayout composer = new LinearLayout(host);
            composer.setGravity(Gravity.CENTER_VERTICAL);
            composer.setPadding(dp(8), 0, dp(8), 0);
            input = new EditText(host) {
                @Override public boolean onKeyPreIme(int keyCode, KeyEvent event) {
                    if (keyCode == KeyEvent.KEYCODE_BACK && event.getAction() == KeyEvent.ACTION_UP) {
                        endTyping();
                        return true;
                    }
                    return super.onKeyPreIme(keyCode, event);
                }
            };
            input.setSingleLine(true);
            input.setFilters(new InputFilter[]{new InputFilter.LengthFilter(4000)});
            input.setImeOptions(EditorInfo.IME_ACTION_SEND | EditorInfo.IME_FLAG_NO_EXTRACT_UI
                    | EditorInfo.IME_FLAG_NO_FULLSCREEN);
            input.setTextSize(14);
            input.setTextColor(INK);
            input.setHintTextColor(ACCENT);
            input.setHint("消息");
            input.setEnabled(false);
            input.setBackground(surface(0xfffffbfd, 12));
            input.setBackgroundTintList(ColorStateList.valueOf(0xfffffbfd));
            input.setPadding(dp(10), 0, dp(8), 0);
            input.setOnClickListener(view -> beginTyping());
            input.setOnFocusChangeListener((view, focused) -> {
                if (focused) beginTyping();
                else if (typing) endTyping();
            });
            input.setOnEditorActionListener((view, action, event) -> {
                if (action == EditorInfo.IME_ACTION_SEND) {
                    submit();
                    return true;
                }
                return false;
            });
            composer.addView(input, new LinearLayout.LayoutParams(0, dp(38), 1));
            send = control("发送", "发送消息", 13);
            send.setTextColor(ACCENT);
            send.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
            send.setOnClickListener(view -> submit());
            send.setEnabled(false);
            composer.addView(send, new LinearLayout.LayoutParams(dp(48), -1));
            addView(composer, new LinearLayout.LayoutParams(-1, dp(48)));
            requestFocus();

            setOnApplyWindowInsetsListener((view, insets) -> {
                post(this::fitToKeyboard);
                return insets;
            });
            getViewTreeObserver().addOnGlobalLayoutListener(this::fitToKeyboard);
        }

        void saveDraft() {
            if (!key.isEmpty()) drafts.put(key, input.getText().toString());
        }

        void bind(JSONObject state) {
            String nextKey = state.optString("key");
            if (!key.equals(nextKey)) {
                saveDraft();
                key = nextKey;
                String draft = drafts.get(key);
                input.setText(draft == null ? "" : draft);
                input.setSelection(input.length());
            }
            String name = state.optString("name", "小爱机");
            title.setText(name);
            initials.setText(name.isEmpty() ? "爱" : name.substring(0, name.offsetByCodePoints(0, 1)));
            String nextAvatar = state.optString("avatar");
            if (!nextAvatar.equals(avatarData)) {
                avatarData = nextAvatar;
                avatar.setImageDrawable(null);
                if (!avatarData.isEmpty()) {
                    try {
                        byte[] bytes = Base64.decode(avatarData, Base64.DEFAULT);
                        avatar.setImageBitmap(BitmapFactory.decodeByteArray(bytes, 0, bytes.length));
                    } catch (IllegalArgumentException ignored) { /* Initial remains available. */ }
                }
            }
            writable = state.optBoolean("writable");
            busy = state.optBoolean("busy");
            if (!writable) endTyping();
            input.setEnabled(writable);
            input.setHint(state.optBoolean("call") ? "在通话中说…" : "发消息…");
            refreshSend();
            String text = state.optString("text", "回到小爱机选择聊天对象");
            String nextId = nextKey + ":" + state.optString("replyId");
            if (!nextId.equals(replyId) || !TextUtils.equals(message.getText(), text)) {
                replyId = nextId;
                message.setText(text);
                messages.post(() -> messages.scrollTo(0, 0));
            }
        }

        private void refreshSend() {
            boolean canSend = writable && !busy && sendingKey.isEmpty();
            send.setEnabled(canSend);
            send.setAlpha(canSend ? 1f : 0.45f);
        }

        private void submit() {
            String original = input.getText().toString();
            String text = original.trim();
            if (!send.isEnabled() || text.isEmpty() || !sendingKey.isEmpty()) return;
            String target = key;
            sendingKey = target;
            saveDraft();
            refreshSend();
            final long ticket=++sendSequence;
            ui.postDelayed(()->{
                if(ticket==sendSequence&&target.equals(sendingKey)){
                    sendingKey="";if(panel!=null){panel.input.setError("后台暂未确认发送，请先核对聊天记录，草稿已保留");panel.refreshSend();}
                }
            },15000L);
            web.evaluateJavascript("Boolean(window.XaFloating?.send(" + JSONObject.quote(target)
                    + "," + JSONObject.quote(text) + "))", result -> {
                if(ticket!=sendSequence)return;
                if (target.equals(sendingKey)) sendingKey = "";
                if ("true".equals(result)) {
                    if (original.equals(drafts.get(target))) drafts.remove(target);
                    if (panel != null && panel.key.equals(target)
                            && TextUtils.equals(original, panel.input.getText())) panel.input.setText("");
                }
                if (panel != null) {
                    if (!"true".equals(result) && panel.key.equals(target)) {
                        panel.input.setError("暂时无法发送，草稿已保留");
                    }
                    panel.refreshSend();
                }
            });
        }

        private void beginTyping() {
            if (typing || this != panel || !writable) return;
            typing = true;
            showKeyboardOnFocus = true;
            params.flags &= ~WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
            if (!updateWindow(this, params)) {
                endTyping();
                return;
            }
            input.requestFocus();
            post(this::showKeyboardWhenFocused);
        }

        private void showKeyboardWhenFocused() {
            if (this == panel && typing && hasWindowFocus() && showKeyboardOnFocus && ime != null) {
                showKeyboardOnFocus = false;
                ime.showSoftInput(input, InputMethodManager.SHOW_IMPLICIT);
            }
        }

        @Override public void onWindowFocusChanged(boolean focused) {
            super.onWindowFocusChanged(focused);
            if (focused) post(this::showKeyboardWhenFocused);
            else if (typing) endTyping();
        }

        private void endTyping() {
            if (!typing) return;
            typing = false;
            showKeyboardOnFocus = false;
            imeWasVisible = false;
            if (ime != null) ime.hideSoftInputFromWindow(input.getWindowToken(), 0);
            requestFocus();
            if (this != panel) return;
            params.flags |= WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE;
            if (!fitToKeyboard()) updateWindow(this, params);
        }

        private int visibleBottom(Rect bounds) {
            if (!typing) return bounds.bottom;
            if (Build.VERSION.SDK_INT >= 30) {
                WindowInsets insets = getRootWindowInsets();
                if (insets != null && insets.isVisible(WindowInsets.Type.ime())) {
                    int bottom = wm.getMaximumWindowMetrics().getBounds().height()
                            - insets.getInsets(WindowInsets.Type.ime()).bottom;
                    return clamp(bottom, bounds.top, bounds.bottom);
                }
            }
            Rect visible = new Rect();
            getWindowVisibleDisplayFrame(visible);
            // On old releases, and when a vendor omits IME insets, use the resized display frame.
            return visible.bottom > bounds.top && bounds.bottom - visible.bottom > dp(80)
                    ? visible.bottom : bounds.bottom;
        }

        private boolean fitToKeyboard() {
            if (this != panel) return false;
            Rect bounds = safeBounds();
            int bottom = visibleBottom(bounds);
            boolean keyboardVisible = bottom < bounds.bottom;
            if (typing && imeWasVisible && !keyboardVisible) {
                endTyping();
                return true;
            }
            imeWasVisible = keyboardVisible;
            int height = Math.min(dp(184), Math.max(1, bottom - bounds.top));
            int desiredY = panelY < 0 ? bounds.top + (bounds.height() - dp(184)) / 3 : panelY;
            int y = clamp(desiredY, bounds.top, bottom - height);
            if (params.y == y && params.height == height) return false;
            params.y = y;
            params.height = height;
            updateWindow(this, params);
            updateCaption();
            return true;
        }
    }
}


