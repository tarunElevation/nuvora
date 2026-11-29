package com.tarun.nuvora;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
@CapacitorPlugin(name = "Updater")
public class UpdaterPlugin extends Plugin {
  private volatile boolean cancelled = false;
  @PluginMethod public void canInstall(PluginCall c) {
    JSObject r = new JSObject();
    r.put("value", Build.VERSION.SDK_INT < 26 || getContext().getPackageManager().canRequestPackageInstalls());
    c.resolve(r);
  }
  @PluginMethod public void openSettings(PluginCall c) {
    Intent i = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getContext().getPackageName()));
    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    getContext().startActivity(i);
    c.resolve();
  }
  @PluginMethod public void version(PluginCall c) {
    try {
      android.content.pm.PackageInfo p = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
      long code = Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode;
      JSObject r = new JSObject(); r.put("code", code); c.resolve(r);
    } catch (Exception e) { c.reject("error"); }
  }
  @PluginMethod public void biometricAvailable(PluginCall c) {
    JSObject r = new JSObject();
    int s = androidx.biometric.BiometricManager.from(getContext()).canAuthenticate(androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK);
    r.put("value", s == androidx.biometric.BiometricManager.BIOMETRIC_SUCCESS);
    c.resolve(r);
  }
  @PluginMethod public void biometricAuth(PluginCall c) {
    final String title = c.getString("title", "Unlock NUVORA");
    getActivity().runOnUiThread(() -> {
      try {
        androidx.biometric.BiometricPrompt.PromptInfo info = new androidx.biometric.BiometricPrompt.PromptInfo.Builder()
          .setTitle(title).setNegativeButtonText("Use PIN")
          .setAllowedAuthenticators(androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_WEAK).build();
        androidx.biometric.BiometricPrompt bp = new androidx.biometric.BiometricPrompt(getActivity(),
          androidx.core.content.ContextCompat.getMainExecutor(getContext()),
          new androidx.biometric.BiometricPrompt.AuthenticationCallback() {
            @Override public void onAuthenticationSucceeded(androidx.biometric.BiometricPrompt.AuthenticationResult result) { JSObject r = new JSObject(); r.put("ok", true); c.resolve(r); }
            @Override public void onAuthenticationError(int code, CharSequence msg) { JSObject r = new JSObject(); r.put("ok", false); c.resolve(r); }
          });
        bp.authenticate(info);
      } catch (Exception e) { JSObject r = new JSObject(); r.put("ok", false); c.resolve(r); }
    });
  }
  @PluginMethod public void askNotif(PluginCall c) {
    if (Build.VERSION.SDK_INT >= 33 && androidx.core.content.ContextCompat.checkSelfPermission(getContext(), "android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      androidx.core.app.ActivityCompat.requestPermissions(getActivity(), new String[] { "android.permission.POST_NOTIFICATIONS" }, 7001);
    }
    c.resolve();
  }
  @PluginMethod public void scheduleReminders(PluginCall c) {
    try {
      ReminderReceiver.cancelAll(getContext());
      ReminderReceiver.store(getContext(), c.getString("json", "[]"));
      ReminderReceiver.schedule(getContext());
      c.resolve();
    } catch (Exception e) { c.reject(e.getMessage() == null ? "error" : e.getMessage()); }
  }
  @PluginMethod public void exitApp(PluginCall c) { getActivity().moveTaskToBack(true); c.resolve(); }
  @PluginMethod public void cancel(PluginCall c) { cancelled = true; c.resolve(); }
  @PluginMethod public void download(PluginCall c) {
    final String url = c.getString("url");
    cancelled = false;
    new Thread(() -> {
      try {
        HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
        h.setConnectTimeout(15000); h.setReadTimeout(30000);
        int total = h.getContentLength();
        File f = new File(getContext().getCacheDir(), "update.apk");
        try (InputStream in = h.getInputStream(); FileOutputStream out = new FileOutputStream(f)) {
          byte[] b = new byte[16384]; long done = 0; int n, last = -1;
          while ((n = in.read(b)) > 0) {
            if (cancelled) { f.delete(); c.reject("cancelled"); return; }
            out.write(b, 0, n); done += n;
            int p = total > 0 ? (int) (done * 100 / total) : 0;
            if (p != last) { last = p; JSObject o = new JSObject(); o.put("percent", p); notifyListeners("progress", o); }
          }
        }
        c.resolve();
      } catch (Exception e) { c.reject(e.getMessage() == null ? "error" : e.getMessage()); }
    }).start();
  }
  @PluginMethod public void install(PluginCall c) {
    File f = new File(getContext().getCacheDir(), "update.apk");
    Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".updater", f);
    Intent i = new Intent(Intent.ACTION_VIEW);
    i.setDataAndType(u, "application/vnd.android.package-archive");
    i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
    getContext().startActivity(i);
    c.resolve();
  }
  @PluginMethod public void shareFile(PluginCall c) {
    String name = c.getString("name"), data = c.getString("data"), mime = c.getString("mime", "application/octet-stream");
    if (name == null || data == null) { c.reject("missing file"); return; }
    try {
      File dir = new File(getContext().getCacheDir(), "exports");
      if (!dir.exists()) dir.mkdirs();
      File f = new File(dir, name.replaceAll("[^A-Za-z0-9._-]", "_"));
      try (FileOutputStream out = new FileOutputStream(f)) { out.write(android.util.Base64.decode(data, android.util.Base64.DEFAULT)); }
      Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".updater", f);
      Intent s = new Intent(Intent.ACTION_SEND);
      s.setType(mime);
      s.putExtra(Intent.EXTRA_STREAM, u);
      s.setClipData(android.content.ClipData.newRawUri(name, u));
      s.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
      Intent ch = Intent.createChooser(s, "Save or share " + name);
      ch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
      getContext().startActivity(ch);
      c.resolve();
    } catch (Exception e) { c.reject(e.getMessage() == null ? "error" : e.getMessage()); }
  }
}
