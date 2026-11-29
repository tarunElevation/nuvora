package com.tarun.nuvora;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import org.json.JSONArray;
import org.json.JSONObject;

public class ReminderReceiver extends BroadcastReceiver {
  static final String CH = "nuvora_reminders", PREF = "nuvora_rem", KEY = "items";

  @Override public void onReceive(Context ctx, Intent i) {
    if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction())) { schedule(ctx); return; }
    String title = i.getStringExtra("title"), body = i.getStringExtra("body");
    show(ctx, i.getIntExtra("id", 1), title == null ? "NUVORA" : title, body == null ? "" : body);
  }

  static void show(Context ctx, int id, String title, String body) {
    try {
      NotificationManager nm = (NotificationManager) ctx.getSystemService(Context.NOTIFICATION_SERVICE);
      if (Build.VERSION.SDK_INT >= 26) nm.createNotificationChannel(new NotificationChannel(CH, "Reminders", NotificationManager.IMPORTANCE_DEFAULT));
      Intent open = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
      NotificationCompat.Builder b = new NotificationCompat.Builder(ctx, CH)
        .setSmallIcon(R.drawable.ic_stat_nuvora).setContentTitle(title).setContentText(body)
        .setStyle(new NotificationCompat.BigTextStyle().bigText(body)).setAutoCancel(true);
      if (open != null) b.setContentIntent(PendingIntent.getActivity(ctx, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
      nm.notify(id, b.build());
    } catch (Exception e) { }
  }

  static PendingIntent pending(Context ctx, int id, String title, String body, int flags) {
    Intent i = new Intent(ctx, ReminderReceiver.class);
    i.setAction("nuvora.REMIND." + id);
    i.putExtra("id", id); i.putExtra("title", title); i.putExtra("body", body);
    return PendingIntent.getBroadcast(ctx, id, i, flags | PendingIntent.FLAG_IMMUTABLE);
  }

  static void store(Context ctx, String json) { ctx.getSharedPreferences(PREF, 0).edit().putString(KEY, json).apply(); }

  static void cancelAll(Context ctx) {
    try {
      AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
      JSONArray arr = new JSONArray(ctx.getSharedPreferences(PREF, 0).getString(KEY, "[]"));
      for (int k = 0; k < arr.length(); k++) {
        PendingIntent pi = pending(ctx, arr.getJSONObject(k).getInt("id"), "", "", PendingIntent.FLAG_NO_CREATE);
        if (pi != null) { am.cancel(pi); pi.cancel(); }
      }
    } catch (Exception e) { }
  }

  static void schedule(Context ctx) {
    try {
      AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
      JSONArray arr = new JSONArray(ctx.getSharedPreferences(PREF, 0).getString(KEY, "[]"));
      long now = System.currentTimeMillis();
      for (int k = 0; k < arr.length(); k++) {
        JSONObject o = arr.getJSONObject(k);
        long at = o.getLong("at");
        if (at <= now) continue;
        PendingIntent pi = pending(ctx, o.getInt("id"), o.optString("title"), o.optString("body"), PendingIntent.FLAG_UPDATE_CURRENT);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
      }
    } catch (Exception e) { }
  }
}
