# واجهة الجافاسكربت: تُنادى بالاسم من صفحة الويب، فلا يجوز تغيير أسماء دوالها.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface
-keepattributes *Annotation*
-dontwarn org.json.**
# مزوّدات الودجت والمستقبلات تُقرأ من البيان بالاسم.
-keep class com.anyas.app.HijriWidgetProvider { *; }
-keep class com.anyas.app.PrayerWidgetProvider { *; }
-keep class com.anyas.app.BootReceiver { *; }
-keep class com.anyas.app.ReminderReceiver { *; }
-keep class com.anyas.app.RainReceiver { *; }
