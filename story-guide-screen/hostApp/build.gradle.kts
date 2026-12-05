// "hostApp": the Story Guide app for Windows and Debian.
import org.jetbrains.compose.desktop.application.dsl.TargetFormat

plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.compose)
}

kotlin {
    jvmToolchain(21)
}

dependencies {
    implementation(project(":shared"))
    implementation(compose.desktop.currentOs)
}

compose.desktop {
    application {
        mainClass = "org.tellersforge.screen.host.MainKt"

        nativeDistributions {
            // Windows installer and Debian package, built later in Milestone 5.
            targetFormats(TargetFormat.Msi, TargetFormat.Deb)
            packageName = "tellers-forge-screen"
            packageVersion = "0.1.0"
            description = "Teller's Forge digital Story Guide screen"
            vendor = "Teller's Forge"
        }
    }
}
