package io.github.oxthac0.aodkaleidoscope;

import android.app.*;
import android.content.*;
import android.os.*;
import android.provider.Settings;
import android.util.Log;

/** Event-driven only. Android owns the idle timeout and DreamService lifecycle. */
public final class ChargingMonitor extends Service {
    private static final String CHANNEL = "charging";
    private static final String STOP = "stop";
    private static final int ID = 42;
    private boolean registered;

    static boolean enabled(Context context) {
        return context.getSharedPreferences(CHANNEL, MODE_PRIVATE).getBoolean("enabled", false);
    }

    static void setEnabled(Context context, boolean enabled) {
        context.getSharedPreferences(CHANNEL, MODE_PRIVATE).edit().putBoolean("enabled",enabled).apply();
        if (enabled) startIfEnabled(context);
        else context.stopService(new Intent(context, ChargingMonitor.class));
    }

    static void startIfEnabled(Context context) {
        if (!enabled(context)) return;
        Intent intent = new Intent(context, ChargingMonitor.class);
        try {
            if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(intent);
            else context.startService(intent);
        } catch (IllegalStateException | SecurityException e) {
            Log.w("ChargingMonitor", "Background start unavailable. Retry on next app launch.", e);
        }
    }

    public static final class Startup extends BroadcastReceiver {
        @Override public void onReceive(Context context, Intent intent) {
            if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) ||
                    Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) {
                startIfEnabled(context);
            }
        }
    }

    private boolean selected() {
        ContentResolver resolver = getContentResolver();
        String components = Settings.Secure.getString(resolver, "screensaver_components");
        if (components == null || Settings.Secure.getInt(resolver,"screensaver_enabled",0) == 0) return false;
        ComponentName dream = new ComponentName(this,KaleidoscopeDreamService.class);
        for (String item : components.split(",")) {
            if (dream.equals(ComponentName.unflattenFromString(item))) return true;
        }
        return false;
    }

    private Notification notification(boolean plugged) {
        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= 26) {
            getSystemService(NotificationManager.class).createNotificationChannel(
                new NotificationChannel(CHANNEL,"Charging monitor",NotificationManager.IMPORTANCE_LOW));
            builder = new Notification.Builder(this,CHANNEL);
        } else builder = new Notification.Builder(this).setPriority(Notification.PRIORITY_LOW);
        PendingIntent open = PendingIntent.getActivity(this,0,new Intent(this,MainActivity.class),
            PendingIntent.FLAG_IMMUTABLE);
        PendingIntent stop = PendingIntent.getService(this,0,new Intent(this,ChargingMonitor.class)
            .setAction(STOP),PendingIntent.FLAG_IMMUTABLE);
        return builder.setSmallIcon(R.drawable.ic_prism_mono).setOngoing(true).setOnlyAlertOnce(true)
            .setShowWhen(false).setContentIntent(open).setContentTitle("Kaleidoscope charging monitor")
            .setContentText(!selected() ? "Select Kaleidoscope in screen saver settings" :
                plugged ? "Power connected · Screen saver starts after inactivity" : "Waiting for power")
            .addAction(new Notification.Action.Builder(null,"Turn off monitor",stop).build()).build();
    }

    @SuppressWarnings("deprecation")
    private void wakeIfAsleep() {
        PowerManager power = getSystemService(PowerManager.class);
        if (power.isInteractive() || !selected()) return;
        // A one-shot wake only. Never unlock, keep the screen on or launch an activity.
        PowerManager.WakeLock pulse = power.newWakeLock(
            PowerManager.SCREEN_DIM_WAKE_LOCK | PowerManager.ACQUIRE_CAUSES_WAKEUP,
            "Kaleidoscope:ChargerConnected");
        pulse.acquire(1000);
    }

    private final BroadcastReceiver powerEvents = new BroadcastReceiver() {
        @Override public void onReceive(Context context, Intent intent) {
            boolean connected = Intent.ACTION_POWER_CONNECTED.equals(intent.getAction());
            if (connected) wakeIfAsleep();
            getSystemService(NotificationManager.class).notify(ID,notification(connected));
        }
    };

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && STOP.equals(intent.getAction())) {
            setEnabled(this,false);
            return START_NOT_STICKY;
        }
        if (!enabled(this)) {
            stopSelf();
            return START_NOT_STICKY;
        }
        Intent battery = registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        startForeground(ID,notification(battery != null && battery.getIntExtra(BatteryManager.EXTRA_PLUGGED,0)!=0));
        if (!registered) {
            IntentFilter filter = new IntentFilter(Intent.ACTION_POWER_CONNECTED);
            filter.addAction(Intent.ACTION_POWER_DISCONNECTED);
            registerReceiver(powerEvents,filter);
            registered=true;
        }
        return START_STICKY;
    }

    @Override public void onDestroy() {
        if (registered) unregisterReceiver(powerEvents);
        super.onDestroy();
    }

    @Override public IBinder onBind(Intent intent) { return null; }
}
