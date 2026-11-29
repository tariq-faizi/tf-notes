package tf.about;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;

/**
 * About-the-developer module: opens a contact link outside the app (browser, WhatsApp, mail app ...).
 * Only https and mailto links are accepted. No permission is needed. Same file in every TF app:
 *   @JavascriptInterface public void openLink(final String url) { runOnUiThread(() -> AboutLinks.open(MainActivity.this, url)); }
 */
public final class AboutLinks {
    private AboutLinks() {}

    public static boolean open(Activity a, String url) {
        if (a == null || url == null) return false;
        String u = url.trim(), low = u.toLowerCase();
        boolean mail = low.startsWith("mailto:");
        if (!mail && !low.startsWith("https://")) return false;
        try {
            Intent i = new Intent(mail ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW, Uri.parse(u));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            a.startActivity(i);
            return true;
        } catch (Throwable t) {
            try { Toast.makeText(a, "No app can open this link", Toast.LENGTH_SHORT).show(); } catch (Throwable ignored) {}
            return false;
        }
    }
}
