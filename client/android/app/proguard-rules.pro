# Capacitor Core
-keep class com.getcapacitor.** { *; }
-dontwarn com.getcapacitor.**

# Capacitor Plugins
-keep class com.capacitorjs.plugins.** { *; }
-dontwarn com.capacitorjs.plugins.**

# Preserve annotations used by Capacitor
-keepattributes *Annotation*
-keepattributes Signature
-keepattributes Exceptions
-keepattributes InnerClasses
-keepattributes EnclosingMethod

# WebView JavaScript interfaces
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# OkHttp / Networking
-dontwarn okhttp3.**
-dontwarn okio.**
-keep class okhttp3.** { *; }
-keep interface okhttp3.** { *; }

# Google Play Services
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# Firebase (safe even if unused)
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**

# Keep enum values
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# Preserve line numbers for crash debugging
-keepattributes SourceFile,LineNumberTable

# Preserve source filenames
-renamesourcefileattribute SourceFile