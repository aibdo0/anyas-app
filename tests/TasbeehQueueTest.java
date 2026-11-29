package com.anyas.app;

/** Plain JVM test for the widget tap queue. Run: javac -d /tmp/tq android/app/src/main/java/com/anyas/app/TasbeehQueue.java tests/TasbeehQueueTest.java && java -cp /tmp/tq com.anyas.app.TasbeehQueueTest */
public class TasbeehQueueTest {
    static int passed = 0;
    static void eq(Object a, Object b, String name) {
        if (!a.equals(b)) throw new AssertionError(name + ": expected " + b + " got " + a);
        passed++; System.out.println("ok - " + name);
    }
    public static void main(String[] args) {
        String q = "";
        q = TasbeehQueue.add(q, 1, "2026-11-28", "subhanallah");
        q = TasbeehQueue.add(q, 2, "2026-11-28", "subhanallah");
        q = TasbeehQueue.add(q, 3, "2026-11-29", "alhamdulillah");
        eq(TasbeehQueue.size(q), 3, "three taps queued");
        eq(TasbeehQueue.count(q, "2026-11-28", "subhanallah"), 2, "count per day and dhikr (yesterday)");
        eq(TasbeehQueue.count(q, "2026-11-29", "subhanallah"), 0, "no leak across dhikr");
        eq(TasbeehQueue.count(q, "2026-11-29", "alhamdulillah"), 1, "count today other dhikr");
        eq(TasbeehQueue.dropUpTo(q, 0), q, "applied 0 drops nothing");
        eq(TasbeehQueue.dropUpTo(q, 2), "3,2026-11-29,alhamdulillah", "applied 2 keeps later taps only");
        eq(TasbeehQueue.dropUpTo(q, 3), "", "applied 3 empties queue");
        eq(TasbeehQueue.dropUpTo(TasbeehQueue.dropUpTo(q, 2), 2), "3,2026-11-29,alhamdulillah", "dropping twice is the same (idempotent)");
        eq(TasbeehQueue.itemsJson(q), "{\"items\":[{\"s\":1,\"d\":\"2026-11-28\",\"id\":\"subhanallah\"},{\"s\":2,\"d\":\"2026-11-28\",\"id\":\"subhanallah\"},{\"s\":3,\"d\":\"2026-11-29\",\"id\":\"alhamdulillah\"}]}", "json keeps seq, date and id");
        eq(TasbeehQueue.itemsJson(""), "{\"items\":[]}", "empty json");
        eq(TasbeehQueue.add("", 9, "2026-11-29", "a,b;c"), "9,2026-11-29,abc", "ids are cleaned");
        String full = "";
        for (int i = 1; i <= TasbeehQueue.MAX_ENTRIES; i++) full = TasbeehQueue.add(full, i, "2026-11-29", "x");
        eq(TasbeehQueue.size(full), TasbeehQueue.MAX_ENTRIES, "queue full");
        eq(TasbeehQueue.add(full, 99999, "2026-11-29", "x"), full, "full queue refuses new taps");
        eq(TasbeehQueue.dropUpTo("garbage;1,2026-11-29,x", 0), "1,2026-11-29,x", "garbage entries dropped");
        System.out.println(passed + " queue checks passed");
    }
}
