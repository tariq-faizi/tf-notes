package android.print;

import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import java.io.File;

/**
 * Writes a WebView print adapter straight to a PDF file, without showing the system print dialog.
 * It lives in the android.print package because the two result-callback classes have package-private
 * constructors. If a phone refuses this, the caller falls back to the normal print dialog.
 */
public class PdfMaker {
    public interface Done { void result(boolean ok, String message); }

    public static void write(final PrintDocumentAdapter adapter, PrintAttributes attrs, final File out, final Done done) {
        try {
            adapter.onStart();
            adapter.onLayout(null, attrs, null, new PrintDocumentAdapter.LayoutResultCallback() {
                @Override public void onLayoutFinished(PrintDocumentInfo info, boolean changed) {
                    try {
                        final ParcelFileDescriptor pfd = ParcelFileDescriptor.open(out,
                                ParcelFileDescriptor.MODE_READ_WRITE | ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE);
                        adapter.onWrite(new PageRange[]{PageRange.ALL_PAGES}, pfd, new CancellationSignal(),
                                new PrintDocumentAdapter.WriteResultCallback() {
                                    @Override public void onWriteFinished(PageRange[] pages) {
                                        try { pfd.close(); } catch (Throwable ignored) {}
                                        try { adapter.onFinish(); } catch (Throwable ignored) {}
                                        done.result(out.length() > 0, out.length() > 0 ? null : "empty file");
                                    }
                                    @Override public void onWriteFailed(CharSequence error) {
                                        try { pfd.close(); } catch (Throwable ignored) {}
                                        try { adapter.onFinish(); } catch (Throwable ignored) {}
                                        done.result(false, "write failed: " + error);
                                    }
                                    @Override public void onWriteCancelled() {
                                        try { pfd.close(); } catch (Throwable ignored) {}
                                        done.result(false, "write cancelled");
                                    }
                                });
                    } catch (Throwable t) {
                        done.result(false, String.valueOf(t));
                    }
                }
                @Override public void onLayoutFailed(CharSequence error) { done.result(false, "layout failed: " + error); }
                @Override public void onLayoutCancelled() { done.result(false, "layout cancelled"); }
            }, null);
        } catch (Throwable t) {
            done.result(false, String.valueOf(t));
        }
    }
}
