package com.tarun.nuvora;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
  @Override public void onCreate(Bundle s) { registerPlugin(UpdaterPlugin.class); super.onCreate(s); }
}
