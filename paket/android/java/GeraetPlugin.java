package de.familyprojekt.notizblock;

import android.Manifest;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/** Fragt vor dem ersten Hören nach dem Mikrofon: { erlaubt }. */
@CapacitorPlugin(name = "Geraet", permissions = { @Permission(alias = "mikrofon", strings = { Manifest.permission.RECORD_AUDIO }) })
public class GeraetPlugin extends Plugin {
    private boolean erlaubt() { return getPermissionState("mikrofon") == PermissionState.GRANTED; }

    @PluginMethod public void mikrofon(PluginCall call) {
        if (erlaubt()) { call.resolve(new JSObject().put("erlaubt", true)); return; }
        requestPermissionForAlias("mikrofon", call, "mikrofonZurueck");
    }

    @PermissionCallback private void mikrofonZurueck(PluginCall call) { call.resolve(new JSObject().put("erlaubt", erlaubt())); }
}
