package de.dtm.kreativstudio;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.os.Build;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.util.Arrays;

/** Netzwerk (UDP/SNMP) und USB-Rohzugriff für die Epson-Wartung. Das Protokoll selbst steckt im JavaScript. */
public class EpsonLink {
    private static final String ACTION_PERM = "de.dtm.kreativstudio.USB_PERMISSION";
    private final Context ctx;
    private UsbDeviceConnection conn;
    private UsbInterface iface;
    private UsbEndpoint epIn, epOut;

    public EpsonLink(Context c) { ctx = c; }

    /** Sendet ein UDP-Paket und sammelt Antworten bis zum Timeout. */
    public String udp(String host, int port, String b64, int timeoutMs, boolean broadcast) {
        JSONArray out = new JSONArray();
        DatagramSocket s = null;
        try {
            byte[] data = Base64.decode(b64, Base64.NO_WRAP);
            s = new DatagramSocket();
            s.setBroadcast(broadcast);
            s.setSoTimeout(Math.max(100, timeoutMs));
            s.send(new DatagramPacket(data, data.length, InetAddress.getByName(host), port));
            long end = System.currentTimeMillis() + timeoutMs;
            byte[] buf = new byte[8192];
            while (System.currentTimeMillis() < end) {
                try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    s.setSoTimeout((int) Math.max(50, end - System.currentTimeMillis()));
                    s.receive(p);
                    JSONObject o = new JSONObject();
                    o.put("ip", p.getAddress().getHostAddress());
                    o.put("b64", Base64.encodeToString(Arrays.copyOf(p.getData(), p.getLength()), Base64.NO_WRAP));
                    out.put(o);
                    if (!broadcast) break;
                } catch (SocketTimeoutException te) { break; }
            }
        } catch (Exception e) {
            return "ERR:" + e.getMessage();
        } finally { if (s != null) s.close(); }
        return out.toString();
    }

    private UsbManager um() { return (UsbManager) ctx.getSystemService(Context.USB_SERVICE); }

    public String usbList() {
        JSONArray a = new JSONArray();
        try {
            for (UsbDevice d : um().getDeviceList().values()) {
                if (d.getVendorId() != 0x04b8) continue;
                JSONObject o = new JSONObject();
                o.put("id", d.getDeviceName());
                o.put("vid", d.getVendorId());
                o.put("pid", d.getProductId());
                String pn = Build.VERSION.SDK_INT >= 21 ? d.getProductName() : null;
                o.put("name", pn == null ? "" : pn);
                o.put("perm", um().hasPermission(d));
                o.put("ifaces", d.getInterfaceCount());
                a.put(o);
            }
        } catch (Exception e) { return "ERR:" + e.getMessage(); }
        return a.toString();
    }

    private UsbDevice find(String id) {
        for (UsbDevice d : um().getDeviceList().values()) if (d.getDeviceName().equals(id)) return d;
        return null;
    }

    /** Öffnet das Gerät; idx = Kandidat (0 = Druckerklasse zuerst). Antwort: OK, PERM, NONE, ERR:… */
    public String usbOpen(String id, int idx) {
        usbClose();
        try {
            UsbDevice d = find(id);
            if (d == null) return "ERR:Gerät nicht gefunden";
            if (!um().hasPermission(d)) {
                int fl = Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0;
                Intent it = new Intent(ACTION_PERM);
                it.setPackage(ctx.getPackageName());
                um().requestPermission(d, PendingIntent.getBroadcast(ctx, 0, it, fl));
                return "PERM";
            }
            // Kandidaten: Schnittstellen mit Bulk-IN und Bulk-OUT, Druckerklasse (7) zuerst
            java.util.List<UsbInterface> cands = new java.util.ArrayList<>();
            for (int pass = 0; pass < 2; pass++)
                for (int i = 0; i < d.getInterfaceCount(); i++) {
                    UsbInterface f = d.getInterface(i);
                    boolean pr = f.getInterfaceClass() == UsbConstants.USB_CLASS_PRINTER;
                    if ((pass == 0) != pr) continue;
                    UsbEndpoint in = null, out = null;
                    for (int e = 0; e < f.getEndpointCount(); e++) {
                        UsbEndpoint ep = f.getEndpoint(e);
                        if (ep.getType() != UsbConstants.USB_ENDPOINT_XFER_BULK) continue;
                        if (ep.getDirection() == UsbConstants.USB_DIR_IN) in = ep; else out = ep;
                    }
                    if (in != null && out != null) cands.add(f);
                }
            if (idx >= cands.size()) return "NONE";
            UsbInterface f = cands.get(idx);
            conn = um().openDevice(d);
            if (conn == null) return "ERR:Öffnen nicht möglich";
            if (!conn.claimInterface(f, true)) { usbClose(); return "ERR:Schnittstelle belegt"; }
            iface = f;
            for (int e = 0; e < f.getEndpointCount(); e++) {
                UsbEndpoint ep = f.getEndpoint(e);
                if (ep.getType() != UsbConstants.USB_ENDPOINT_XFER_BULK) continue;
                if (ep.getDirection() == UsbConstants.USB_DIR_IN) epIn = ep; else epOut = ep;
            }
            return "OK:" + f.getId() + ":" + cands.size();
        } catch (Exception e) { usbClose(); return "ERR:" + e.getMessage(); }
    }

    public int usbWrite(String b64, int timeout) {
        if (conn == null || epOut == null) return -1;
        byte[] d = Base64.decode(b64, Base64.NO_WRAP);
        return conn.bulkTransfer(epOut, d, d.length, timeout);
    }

    public String usbRead(int max, int timeout) {
        if (conn == null || epIn == null) return "";
        byte[] b = new byte[Math.max(64, Math.min(max, 16384))];
        int n = conn.bulkTransfer(epIn, b, b.length, timeout);
        if (n <= 0) return "";
        return Base64.encodeToString(Arrays.copyOf(b, n), Base64.NO_WRAP);
    }

    public void usbClose() {
        try { if (conn != null && iface != null) conn.releaseInterface(iface); } catch (Exception ignored) {}
        try { if (conn != null) conn.close(); } catch (Exception ignored) {}
        conn = null; iface = null; epIn = null; epOut = null;
    }
}
