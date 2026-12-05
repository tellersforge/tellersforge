// "hostApp": the Story Guide app for Windows and Debian.
import org.jetbrains.compose.desktop.application.dsl.TargetFormat

plugins {
    alias(libs.plugins.kotlin.jvm)
    alias(libs.plugins.compose.compiler)
    alias(libs.plugins.compose)
    alias(libs.plugins.kotlin.serialization)
}

kotlin {
    jvmToolchain(21)
}

dependencies {
    implementation(project(":shared"))
    implementation(compose.desktop.currentOs)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.ktor.server.core)  // the host listens on the home Wi-Fi
    implementation(libs.ktor.server.cio)
    implementation(libs.zxing.core)        // draws the QR code
    implementation(libs.jmdns)             // announces the game by name on the Wi-Fi
    runtimeOnly(libs.slf4j.nop)            // keeps the network library quiet

    testImplementation(libs.kotlin.test)
    testImplementation(libs.ktor.client.core)
    testImplementation(libs.ktor.client.cio)
}

// The sample games (test data) ship inside the host app.
sourceSets.main {
    resources.srcDir("../sample-game")
    resources.include("**/story.md", "**/pictures/**")
}

tasks.test {
    useJUnitPlatform()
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
