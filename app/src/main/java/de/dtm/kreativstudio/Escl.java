package de.dtm.kreativstudio;

import android.util.Base64;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.URL;
import java.security.cert.X509Certificate;
import javax.net.ssl.HostnameVerifier;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLSession;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Enumeration;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

/** eSCL / AirScan: Scannen vom Netzwerk-Drucker per HTTP. */
public class Escl {
    private static byte[] readAll(InputStream is) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
        return bo.toByteArray();
    }

    /** Drucker nutzen selbstsignierte Zertifikate – im lokalen Netz akzeptieren. */
    private static void trustAll(HttpsURLConnection h) {
        try {
            TrustManager[] tm = new TrustManager[]{new X509TrustManager() {
                public void checkClientTrusted(X509Certificate[] c, String a) { }
                public void checkServerTrusted(X509Certificate[] c, String a) { }
                public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
            }};
            SSLContext sc = SSLContext.getInstance("TLS");
            sc.init(null, tm, new java.security.SecureRandom());
            h.setSSLSocketFactory(sc.getSocketFactory());
            h.setHostnameVerifier(new HostnameVerifier() {
                public boolean verify(String host, SSLSession s) { return true; }
            });
        } catch (Exception e) { /* ignorieren */ }
    }

    public static String http(String method, String urlS, String body, int timeout) {
        HttpURLConnection c = null;
        try {
            URL u = new URL(urlS);
            c = (HttpURLConnection) u.openConnection();
            if (c instanceof HttpsURLConnection) trustAll((HttpsURLConnection) c);
            c.setConnectTimeout(timeout);
            c.setReadTimeout(timeout);
            c.setRequestMethod(method);
            c.setInstanceFollowRedirects(false);
            if (body != null && body.length() > 0) {
                byte[] b = body.getBytes("UTF-8");
                c.setDoOutput(true);
                c.setRequestProperty("Content-Type", "text/xml");
                c.setFixedLengthStreamingMode(b.length);
                OutputStream os = c.getOutputStream();
                os.write(b);
                os.close();
            }
            int st = c.getResponseCode();
            String loc = c.getHeaderField("Location");
            InputStream is = st >= 400 ? c.getErrorStream() : c.getInputStream();
            byte[] data = is == null ? new byte[0] : readAll(is);
            JSONObject j = new JSONObject();
            j.put("status", st);
            j.put("location", loc == null ? "" : loc);
            j.put("b64", Base64.encodeToString(data, Base64.NO_WRAP));
            return j.toString();
        } catch (Exception e) {
            try { return new JSONObject().put("error", String.valueOf(e.getMessage() != null ? e.getMessage() : e)).toString(); }
            catch (Exception x) { return "{\"error\":\"Fehler\"}"; }
        } finally {
            if (c != null) c.disconnect();
        }
    }

    public static String find() {
        final List<String> prefixes = new ArrayList<>();
        try {
            Enumeration<NetworkInterface> en = NetworkInterface.getNetworkInterfaces();
            for (NetworkInterface ni : Collections.list(en)) {
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InetAddress a : Collections.list(ni.getInetAddresses())) {
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) {
                        String h = a.getHostAddress();
                        String p = h.substring(0, h.lastIndexOf('.'));
                        if (!prefixes.contains(p)) prefixes.add(p);
                    }
                }
            }
        } catch (Exception e) { /* ignorieren */ }
        final JSONArray out = new JSONArray();
        ExecutorService ex = Executors.newFixedThreadPool(48);
        for (final String p : prefixes) {
            for (int i = 1; i < 255; i++) {
                final String ip = p + "." + i;
                ex.submit(new Runnable() {
                    public void run() {
                        try {
                            String r = http("GET", "http://" + ip + "/eSCL/ScannerCapabilities", null, 800);
                            JSONObject j = new JSONObject(r);
                            if (j.optInt("status") != 200) {
                                r = http("GET", "https://" + ip + "/eSCL/ScannerCapabilities", null, 900);
                                j = new JSONObject(r);
                            }
                            if (j.optInt("status") == 200) {
                                String t = new String(Base64.decode(j.optString("b64"), Base64.DEFAULT), "UTF-8");
                                if (t.contains("ScannerCapabilities")) {
                                    String name = ip;
                                    int a = t.indexOf("<pwg:MakeAndModel>");
                                    if (a >= 0) {
                                        int b = t.indexOf("<", a + 18);
                                        if (b > a) name = t.substring(a + 18, b);
                                    }
                                    JSONObject o = new JSONObject();
                                    o.put("ip", ip);
                                    o.put("name", name);
                                    synchronized (out) { out.put(o); }
                                }
                            }
                        } catch (Exception e) { /* ignorieren */ }
                    }
                });
            }
        }
        ex.shutdown();
        try { ex.awaitTermination(40, TimeUnit.SECONDS); } catch (Exception e) { /* ignorieren */ }
        return out.toString();
    }
}
