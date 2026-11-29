package com.anyas.app;

/**
 * Pure helpers for the tasbeeh widget tap queue (no Android classes, so it can be tested on a plain JVM).
 * A queue is a string "seq,date,id;seq,date,id;...". Every tap keeps its own sequence number, date and dhikr id,
 * and stays in the queue until the app confirms (through its applied sequence) that it has counted it.
 */
final class TasbeehQueue {
    static final int MAX_ENTRIES = 5000;

    private TasbeehQueue() { }

    static String clean(String s) {
        return s == null ? "" : s.replace(",", "").replace(";", "").replace("\"", "").replace("\\", "").trim();
    }

    static int size(String q) {
        if (q == null || q.isEmpty()) return 0;
        int n = 1;
        for (int i = 0; i < q.length(); i++) if (q.charAt(i) == ';') n++;
        return n;
    }

    /** Returns the queue with one more tap, or the same queue when it is full (the tap is refused, never silently merged). */
    static String add(String q, long seq, String date, String id) {
        if (q == null) q = "";
        if (size(q) >= MAX_ENTRIES) return q;
        return q + (q.isEmpty() ? "" : ";") + seq + "," + clean(date) + "," + clean(id);
    }

    /** Drops taps the app has already counted (seq less than or equal to applied). */
    static String dropUpTo(String q, long applied) {
        if (q == null || q.isEmpty()) return "";
        StringBuilder out = new StringBuilder();
        for (String e : q.split(";")) {
            String[] p = e.split(",", 3);
            if (p.length < 3) continue;
            long s;
            try { s = Long.parseLong(p[0]); } catch (NumberFormatException x) { continue; }
            if (s <= applied) continue;
            if (out.length() > 0) out.append(';');
            out.append(e);
        }
        return out.toString();
    }

    /** Number of queued taps for one day and dhikr. */
    static int count(String q, String date, String id) {
        if (q == null || q.isEmpty()) return 0;
        int n = 0;
        for (String e : q.split(";")) {
            String[] p = e.split(",", 3);
            if (p.length == 3 && p[1].equals(date) && p[2].equals(id)) n++;
        }
        return n;
    }

    static String itemsJson(String q) {
        StringBuilder sb = new StringBuilder("{\"items\":[");
        boolean first = true;
        if (q != null && !q.isEmpty()) {
            for (String e : q.split(";")) {
                String[] p = e.split(",", 3);
                if (p.length < 3) continue;
                try { Long.parseLong(p[0]); } catch (NumberFormatException x) { continue; }
                if (!first) sb.append(',');
                first = false;
                sb.append("{\"s\":").append(p[0]).append(",\"d\":\"").append(p[1]).append("\",\"id\":\"").append(p[2]).append("\"}");
            }
        }
        return sb.append("]}").toString();
    }
}
