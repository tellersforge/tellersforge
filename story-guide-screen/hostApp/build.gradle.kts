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

// Windows only puts an installer over an installed copy when its number is higher, so the last part grows with every
// commit. Build releases from main in a full clone: a shallow one counts too few.
val installerVersion: String = run {
    val commits = providers.exec {
        commandLine("git", "rev-list", "--count", "HEAD")
        isIgnoreExitValue = true
    }.standardOutput.asText.map { it.trim().toIntOrNull() ?: 0 }
    "0.1.${runCatching { commits.get() }.getOrDefault(0)}"
}

// The V8 engine for the system this build runs on (the installer is built on the system it is for).
val javetV8: String = run {
    val os = System.getProperty("os.name").lowercase()
    val arm = System.getProperty("os.arch").lowercase().let { it.contains("aarch64") || it.contains("arm64") }
    val name = when {
        os.contains("win") -> "windows-x86_64"
        os.contains("mac") -> if (arm) "macos-arm64" else "macos-x86_64"
        else -> if (arm) "linux-arm64" else "linux-x86_64"
    }
    "com.caoccao.javet:javet-v8-$name:${libs.versions.javet.get()}"
}

dependencies {
    implementation(project(":shared"))
    // Compose for the desktop window. These hold the screen libraries for every desktop system;
    // packaging drops the ones the target doesn't need (replaces the deprecated compose.desktop.currentOs).
    implementation(libs.compose.runtime)
    implementation(libs.compose.foundation)
    implementation(libs.compose.ui)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.ktor.server.core)  // the host listens on the home Wi-Fi
    implementation(libs.ktor.server.cio)
    implementation(libs.zxing.core)        // draws the QR code
    implementation(libs.jmdns)             // announces the game by name on the Wi-Fi
    implementation(libs.pdfbox)            // turns map pages in a PDF into pictures
    implementation(libs.jsvg)              // draws the AI's SVG maps, sharp at any zoom
    implementation(libs.jna.platform)      // docks the online AI's window beside the screen on Windows
    runtimeOnly(libs.slf4j.nop)            // keeps the network library quiet
    // Runs the skins' own JavaScript painters (skins/) inside the app, so every drafted skin works
    // without a hand-made Kotlin copy. V8 comes as one native library for the system being built.
    implementation(libs.javet)
    runtimeOnly(javetV8)

    testImplementation(libs.kotlin.test)
    testImplementation(libs.ktor.client.core)
    testImplementation(libs.ktor.client.cio)
    testImplementation(libs.compose.ui.test.desktop) // types into the text boxes in a test, without clicks
}

// The sample games (test data) ship inside the host app.
sourceSets.main {
    resources.srcDir("../sample-game")
    resources.include("**/story.md", "**/context-map.md", "**/pictures/**", "web/**", "world-briefs/**")
}

// The skins' texture painters for the browser page come straight from the skins/ folder of the
// Teller's Forge project, so the page and the approved previews always paint the same textures.
tasks.processResources {
    from("../../skins") {
        include("lib/textures.js", "wildlands/wildlands.js", "hauler/hauler.js")
        eachFile { path = "web/skin/$name" }
        includeEmptyDirs = false
    }
    // Every skin's painters and decor, for the host window (run in V8) and the browser page.
    from("../../skins") {
        include("**/*.js")
        into("web/skins")
        includeEmptyDirs = false
    }
}

tasks.test {
    useJUnitPlatform()
}

// Checks the AI helper against the real local AI (Ollama), without the window: gradlew :hostApp:aiCheck
tasks.register<JavaExec>("aiCheck") {
    group = "verification"
    description = "Runs the AI helper on the test story with the local AI (Ollama) and prints what it said."
    mainClass.set("org.tellersforge.screen.host.AiCheckKt")
    classpath = sourceSets.main.get().runtimeClasspath
    workingDir = projectDir
}

// The installed app carries the wiki's Bestiary (pages and their pictures, about 8 MB), so the
// creature picker works without a copy of the wiki. A wiki the Story Guide puts in
// ~/Teller's Forge Screen/wiki, or TF_WIKI, still wins.
val appResources = layout.buildDirectory.dir("app-resources")
val bundleWiki = tasks.register<Sync>("bundleWiki") {
    from("../../wiki/Bestiary") { into("common/wiki/Bestiary"); include("*.md") }
    from("../../wiki/Images") { into("common/wiki/Images"); include("BE-*") }
    into(appResources)
}

compose.desktop {
    application {
        mainClass = "org.tellersforge.screen.host.MainKt"

        nativeDistributions {
            // Windows installer (.msi) and Debian package (.deb).
            targetFormats(TargetFormat.Msi, TargetFormat.Deb)
            packageName = "tellers-forge-screen"
            packageVersion = installerVersion
            description = "Teller's Forge digital Story Guide screen"
            vendor = "Teller's Forge"
            licenseFile.set(project.file("../LICENSE"))
            appResourcesRootDir.set(appResources)
            // Java parts the app uses beyond the basics: the local AI and Whisper (java.net.http),
            // the game's name on the Wi-Fi (java.naming, java.logging), the microphone (java.desktop),
            // and what the network library needs (java.management, jdk.unsupported).
            modules("java.instrument", "java.net.http", "java.naming", "java.logging", "java.management", "jdk.unsupported", "java.desktop", "java.xml")

            windows {
                menuGroup = "Teller's Forge"
                shortcut = true
                dirChooser = true
                perUserInstall = true // installs without asking for an administrator
                upgradeUuid = "0e3bb3ab-fede-407f-b2a6-065a9c2c0939" // never change: lets new versions replace old ones
                iconFile.set(project.file("../packaging/icons/app.ico"))
            }
            linux {
                packageName = "tellers-forge-screen"
                debMaintainer = "tellersforgeRPG@gmail.com"
                menuGroup = "Game"
                appCategory = "games"
                shortcut = true
                iconFile.set(project.file("../packaging/icons/app.png"))
            }
        }
    }
}

// Every packaging task gets the bundled wiki first.
tasks.matching { it.name.startsWith("package") || it.name.startsWith("create") || it.name.startsWith("prepare") || it.name == "runDistributable" }
    .configureEach { dependsOn(bundleWiki) }

// Windows only: without this, a new version lands beside the old one instead of replacing it (the script says why).
val fixMsiUpdates = project.file("../packaging/fix-msi-updates.ps1")
tasks.matching { it.name == "packageMsi" || it.name == "packageReleaseMsi" }.configureEach {
    inputs.file(fixMsiUpdates)
    doLast {
        outputs.files.asFileTree.matching { include("**/*.msi") }.forEach { msi ->
            val run = ProcessBuilder(
                "powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", fixMsiUpdates.path, "-Msi", msi.path,
            ).redirectErrorStream(true).start()
            val said = run.inputStream.bufferedReader().readText()
            check(run.waitFor() == 0) { "The installer couldn't be fixed: $said" }
        }
    }
}
