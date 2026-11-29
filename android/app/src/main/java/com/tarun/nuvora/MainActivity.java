package com.tarun.nuvora;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle s) {
    registerPlugin(UpdaterPlugin.class);
    super.onCreate(s);
    getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
      @Override public void handleOnBackPressed() {
        try {
          if (getBridge() == null || getBridge().getWebView() == null) { moveTaskToBack(true); return; }
          getBridge().getWebView().evaluateJavascript("(window.__nuvoraBack ? window.__nuvoraBack() : false)", v -> {
            if (!"true".equals(v)) moveTaskToBack(true);
          });
        } catch (Exception e) { moveTaskToBack(true); }
      }
    });
  }
}
