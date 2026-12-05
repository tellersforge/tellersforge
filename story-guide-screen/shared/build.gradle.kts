// "shared": the code every app uses. Built once for desktop (Windows/Debian) and once for Android.
plugins {
    alias(libs.plugins.kotlin.multiplatform)
    alias(libs.plugins.android.kmp.library)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.kotlin.serialization)
    alias(libs.plugins.compose)
}

kotlin {
    jvmToolchain(21)

    jvm("desktop")

    android {
        namespace = "org.tellersforge.screen.shared"
        compileSdk = libs.versions.androidCompileSdk.get().toInt()
        minSdk = libs.versions.androidMinSdk.get().toInt()
    }

    sourceSets {
        commonMain.dependencies {
            implementation(libs.compose.runtime)
            implementation(libs.compose.foundation)
            implementation(libs.compose.ui)
            implementation(libs.kotlinx.serialization.json)
            implementation(libs.ktor.client.core) // the phone talks to the host
        }
        commonTest.dependencies {
            implementation(libs.kotlin.test)
        }
    }
}
